export async function loadCountries(){const res=await fetch('assets/geo/countries.json');return res.json();}
export function projectFlat(lon,lat,width,height){return [(lon+180)/360*width,(90-lat)/180*height];}
