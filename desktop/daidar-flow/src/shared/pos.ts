import type {StockItem} from './inventory'
export type Item=StockItem & {price:number}
export type Shift={id:string;opening:number;balance:number;closed_at:string|null;expected:number;counted:number}
export type Receipt={reference:string;lines:string;subtotal:number;discount:number;method:string;paid:number;created_at:string}
export type Sale={id:string;action:'checkout';shift:string;reference:string;paid:number;discount:number;method:'cash'|'card';lines:{variant:string;price:number;qty:number}[]}
export type Order={channel:'pos'|'web';reference:string;net:number;status:string;paid:number;created_at:string}
export type OrderItem={name:string;label?:string;net:number;qty:number;returned?:number;refunded?:number;tracked?:boolean}
export type OrderRequest={shift?:string;id:string;action:'inbox'|'invoice'|'collect'|'progress'|'refund';offset?:number;reference?:string;channel?:string;from?:string;to?:string;net?:number;token?:string;lines?:{line:number;qty:number;restock:number}[];amount?:number}
export type Request=import('./report').ReportQuery|{id:string;action:'verify';operation:Sale|OrderRequest|import('./inventory').StockRequest}|OrderRequest|Sale|{id:string;action:'state'}|{id:string;action:'open'|'close';amount:number;shift?:string}
export type OrderReply={orders?:Order[];more?:boolean;items?:OrderItem[];date?:string;method?:string;error?:string;ok?:boolean;amount?:number}
export type Reply={offline?:boolean;cachedAt?:number;error?:string;items?:Item[];shift?:Shift;max?:number;receipt?:Receipt;last?:Receipt;ok?:boolean}
