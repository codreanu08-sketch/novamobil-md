// Costs in bani, target margin in basis points. Catalog prices are whole MDL.
export function listPrice(cost:number,target:number,discount:number){
 if(!Number.isSafeInteger(cost)||cost<=0||!Number.isInteger(target)||target<0||target>=10000||!Number.isFinite(discount)||discount<0||discount>=100)return NaN
 const net=Math.ceil(cost*100/(10000-target))
 return Math.ceil(net*100/(100-discount))
}
