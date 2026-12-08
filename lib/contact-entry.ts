/** Suggestions never restrict custom production terminology. */
export const CONTACT_ROLES = ['Producer','Director','Production manager','Production coordinator','Assistant director','Director of photography','Camera operator','Camera assistant','Sound mixer','Boom operator','Gaffer','Grip','Production assistant','Hair / makeup artist','Wardrobe stylist','Art director','Location manager','Catering','Presenter','Interview participant','Actor','Client representative','Brand manager'];
export const CONTACT_DEPARTMENTS = ['Production','Directing','Camera','Sound','Lighting','Grip','Art','Wardrobe','Hair / makeup','Locations','Transportation','Catering','Post-production','Client'];
/** Format only an unambiguous North American number. Preserve other formats and notes. */
export function formatContactPhone(value: string): string {
 const text=value.trim();
 const match=text.match(/^([+\d().\s-]+?)(?:\s*(?:ext\.?|x|#)\s*(\d+))?$/i);
 if(!match)return text;
 const digits=match[1].replace(/\D/g,'');
 const national=digits.length===11&&digits[0]==='1'?digits.slice(1):digits;
 if(national.length!==10||!/^[2-9]\d{2}[2-9]\d{6}$/.test(national)||text.startsWith('+')&&!text.startsWith('+1'))return text;
 return (digits.length===11?'+1 ':'')+`(${national.slice(0,3)}) ${national.slice(3,6)}-${national.slice(6)}`+(match[2]?` ext. ${match[2]}`:'');
}
