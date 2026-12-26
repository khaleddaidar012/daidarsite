export type CatalogRow = {
  product:string; name:string; price:number; currency:string; variant:string|null
  label:string; options:string; barcode:string|null; minor:number|null; unit:string
}
export type Catalog = {store:string;rows:CatalogRow[]}
export type Link = {id:string;label:string}
export type Preview = {created:number;updated:number;unchanged:number;conflicts:string[];changes:string[];fingerprint:string}
export type SyncResponse = {offline?:boolean;links?:Link[];preview?:Preview;error?:string}
