using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

// Only CONNECT headers are parsed. TLS remains end-to-end with the destination.
public sealed class OpenAIRelay : IDisposable {
    readonly TcpListener listener = new TcpListener(IPAddress.Loopback, 0);
    readonly CancellationTokenSource stop = new CancellationTokenSource();
    int codexConnections;
    public int CodexConnections { get { return Volatile.Read(ref codexConnections); } }
    public string Url { get { return "http://127.0.0.1:" + ((IPEndPoint)listener.LocalEndpoint).Port; } }

    public OpenAIRelay() {
        listener.Start();
        Task.Run((Func<Task>)Accept);
    }
    public void Dispose() {
        stop.Cancel();
        listener.Stop();
    }
    async Task Accept() {
        while (!stop.IsCancellationRequested) {
            try {
                TcpClient client = await listener.AcceptTcpClientAsync();
                Serve(client);
            } catch (ObjectDisposedException) { return; }
              catch (SocketException) { if (stop.IsCancellationRequested) return; }
        }
    }
    [DllImport("iphlpapi.dll")]
    static extern uint GetExtendedTcpTable(IntPtr table, ref int bytes, bool sorted, int family, int tableClass, uint reserved);

    static string Owner(Socket socket) {
        // IPv4 TCP_TABLE_OWNER_PID_CONNECTIONS. Match the client end of this loopback pair.
        int bytes = 0;
        GetExtendedTcpTable(IntPtr.Zero, ref bytes, false, 2, 4, 0);
        int src = ((IPEndPoint)socket.RemoteEndPoint).Port;
        int dst = ((IPEndPoint)socket.LocalEndPoint).Port;
        for (int i = 0; i < 3; i++) {
            IntPtr table = Marshal.AllocHGlobal(bytes);
            try {
                uint result = GetExtendedTcpTable(table, ref bytes, false, 2, 4, 0);
                if (result == 122) continue;
                if (result != 0) break;
                int count = Marshal.ReadInt32(table);
                for (int j = 0; j < count; j++) {
                    int row = 4 + j * 24;
                    if (Marshal.ReadInt32(table,row+4) != 0x0100007f ||
                        Marshal.ReadInt32(table,row+12) != 0x0100007f ||
                        (ushort)IPAddress.NetworkToHostOrder(Marshal.ReadInt16(table,row+8)) != src ||
                        (ushort)IPAddress.NetworkToHostOrder(Marshal.ReadInt16(table,row+16)) != dst) continue;
                    using (Process p = Process.GetProcessById(Marshal.ReadInt32(table,row+20)))
                        return p.ProcessName.ToLowerInvariant();
                }
            } finally { Marshal.FreeHGlobal(table); }
        }
        return "";
    }
    public static bool Route(string owner, string host, int port) {
        return port == 443 && (owner == "codex" || owner == "chatgpt") &&
            Regex.IsMatch(host, @"(^|\.)(chatgpt\.com|openai\.com|oaistatic\.com|oaiusercontent\.com)\.?$",
                RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    }
    static async Task<string> Header(NetworkStream stream) {
        byte[] b = new byte[16384];
        for (int n = 0; n < b.Length; n++) {
            if (await stream.ReadAsync(b,n,1) == 0) break;
            if (n >= 3 && b[n-3] == 13 && b[n-2] == 10 && b[n-1] == 13 && b[n] == 10)
                return Encoding.ASCII.GetString(b,0,n+1);
        }
        throw new IOException();
    }
    static Task Send(NetworkStream stream, string text) {
        byte[] b = Encoding.ASCII.GetBytes(text);
        return stream.WriteAsync(b,0,b.Length);
    }
    async void Serve(TcpClient client) {
        try {
            using (client)
            using (TcpClient remote = new TcpClient())
            using (var lifetime = CancellationTokenSource.CreateLinkedTokenSource(stop.Token))
            using (lifetime.Token.Register(client.Close))
            using (lifetime.Token.Register(remote.Close)) {
                lifetime.CancelAfter(20000);
                NetworkStream input = client.GetStream();
                Match m = Regex.Match(await Header(input), @"^CONNECT ([a-zA-Z0-9._-]+|\[[a-fA-F0-9:]+\]):([0-9]{1,5}) HTTP/1\.[01]\r\n");
                if (!m.Success) return;
                string host = m.Groups[1].Value;
                int port = int.Parse(m.Groups[2].Value);
                string owner = Owner(client.Client);
                bool warp = Route(owner,host,port);
                await remote.ConnectAsync(warp ? "127.0.0.1" : host.Trim('[',']'),warp ? 40000 : port);
                NetworkStream output = remote.GetStream();
                if (warp) {
                    await Send(output,"CONNECT "+host+":443 HTTP/1.1\r\nHost: "+host+":443\r\n\r\n");
                    if (!Regex.IsMatch(await Header(output),@"^HTTP/1\.[01] 200\b")) return;
                    if (owner == "codex") Interlocked.Increment(ref codexConnections);
                }
                lifetime.CancelAfter(Timeout.Infinite);
                await Send(input,"HTTP/1.1 200 Connection Established\r\n\r\n");
                Task up = input.CopyToAsync(output), down = output.CopyToAsync(input);
                await Task.WhenAny(up,down);
                client.Close();
                remote.Close();
                await Task.WhenAll(up,down);
            }
        } catch (Exception) {
            // An interrupted tunnel must close, never retry a selected destination directly.
            client.Close();
        }
    }
}
