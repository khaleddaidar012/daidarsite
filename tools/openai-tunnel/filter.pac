function FindProxyForURL(url, host) {
  host = host.toLowerCase().replace(/\.$/, "");
  var roots = ["chatgpt.com", "openai.com", "oaistatic.com", "oaiusercontent.com"];
  for (var i = 0; i < roots.length; i++) {
    var root = roots[i];
    if (host === root || host.slice(-root.length - 1) === "." + root) {
      return "SOCKS5 127.0.0.1:40000; PROXY 127.0.0.1:40000";
    }
  }
  return "DIRECT";
}
