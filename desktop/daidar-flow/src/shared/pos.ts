import type {StockItem} from './inventory'
export type Item=StockItem & {price:number}
export type Shift={id:string;opening:number;balance:number;closed_at:string|null;expected:number;counted:number}
export type Receipt={reference:string;lines:string;subtotal:number;discount:number;method:string;paid:number;created_at:string}
export type Sale={id:string;action:'checkout';shift:string;reference:string;paid:number;discount:number;method:'cash'|'card';lines:{variant:string;price:number;qty:number}[]}
export type Request=Sale|{id:string;action:'state'}|{id:string;action:'open'|'close';amount:number;shift?:string}
export type Reply={error?:string;items?:Item[];shift?:Shift;max?:number;receipt?:Receipt;last?:Receipt;ok?:boolean}
