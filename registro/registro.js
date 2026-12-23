// Página de cuenta del trabajador: crea la cuenta con su invitación o cambia la contraseña. El enlace se usa una vez y se borra de la dirección.
const $=id=>document.getElementById(id),form=$("registro"),estado=$("estado"),boton=$("enviar"),falta=$("falta");
const SERVIDOR="https://pyxjppzlfgmxivcfwkgv.supabase.co/functions/v1/diez67-acceso-dev/";

const fragment=new URLSearchParams(location.hash.slice(1));
const id=fragment.get("id"),token=fragment.get("token"),modo=fragment.get("modo"),recuperacion=modo==="recuperacion";
const fields=recuperacion?["telefono","clave","confirmacion","codigo"]:["nombre","telefono","clave","confirmacion","codigo"];
const TEXTO=recuperacion?"Cambiar mi contraseña":"Crear mi cuenta";
if(recuperacion){$("titulo").textContent="Cambia tu contraseña";$("intro").textContent="Escribe la contraseña nueva con la que vas a entrar en la caja.";$("nombre-campo").hidden=true;$("nombre").disabled=true;boton.textContent=TEXTO;$("nota").textContent="Cuando termines, el propietario vuelve a activar tu cuenta y ya puedes trabajar.";}
const valido=(modo===null||recuperacion)&&[...fragment.keys()].length===(recuperacion?3:2)&&fragment.getAll("id").length===1&&fragment.getAll("token").length===1&&fragment.getAll("modo").length===(recuperacion?1:0)&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id||"")&&/^[a-f0-9]{64}$/.test(token||"");
history.replaceState(null,"",location.pathname);
let ocupado=false,finalizado=false;
// Un enlace nuevo en esta pestaña debe invalidar los datos de la invitación anterior.
window.addEventListener("hashchange",()=>{finalizado=true;boton.disabled=true;location.reload();});

const decir=(texto,clase="")=>{estado.className=clase;estado.textContent=texto;};
// Se acabó: ya no hay nada que rellenar, solo queda el mensaje.
const terminar=(titulo,texto,clase)=>{finalizado=true;form.reset();form.hidden=true;$("titulo").textContent=titulo;$("intro").hidden=true;$("nota").hidden=true;decir(texto,clase);};

boton.disabled=!valido;
if(!valido)terminar("Abre tu enlace","Entra desde el enlace que te mandó el propietario. Si ya lo usaste o no abre, pídele otro.","espera");

// En cada casilla solo entra lo que lleva. Si pegan el teléfono completo, se quita el 53.
$("telefono").addEventListener("input",e=>{let v=e.target.value.replace(/\D/g,"");if(v.length>8&&v.startsWith("53"))v=v.slice(2);e.target.value=v.slice(0,8);});
$("codigo").addEventListener("input",e=>{e.target.value=e.target.value.replace(/\D/g,"").slice(0,6);});
$("ver").addEventListener("click",()=>{const ver=$("clave").type==="password";for(const k of ["clave","confirmacion"])$(k).type=ver?"text":"password";$("ver").textContent=ver?"Ocultar":"Ver";$("ver").setAttribute("aria-pressed",String(ver));});
form.addEventListener("input",e=>{e.target.removeAttribute("aria-invalid");falta.hidden=true;});

const revisar=d=>
 !recuperacion&&d.nombre.trim().length<2?["nombre","Escribe tu nombre y apellidos."]:
 !/^[56][0-9]{7}$/.test(d.telefono)?["telefono","El teléfono lleva 8 dígitos y empieza por 5 o por 6."]:
 d.clave.length<12?["clave","La contraseña necesita 12 letras o números como mínimo."]:
 d.clave!==d.confirmacion?["confirmacion","Las dos contraseñas no son iguales."]:
 !/^[0-9]{6}$/.test(d.codigo)?["codigo","El código lleva 6 números."]:null;

form.addEventListener("submit",async e=>{
 e.preventDefault();if(!valido||ocupado||finalizado)return;
 const data=Object.fromEntries(fields.map(k=>[k,$(k).value])),mal=revisar(data);
 decir("");
 if(mal){falta.textContent=mal[1];falta.hidden=false;$(mal[0]).setAttribute("aria-invalid","true");$(mal[0]).focus();return;}
 // Sin conexión no ha salido nada del teléfono: se puede repetir sin miedo y sin volver a escribir.
 if(navigator.onLine===false){decir("No hay internet. Conéctate y vuelve a tocar el botón.");return;}
 ocupado=true;boton.disabled=true;boton.textContent="Enviando…";
 try{
  const r=await fetch(SERVIDOR+(recuperacion?"recuperacion":"registro"),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id,token,...data}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(30000)});
  const v=await r.json();
  if(r.ok&&v.ok===true&&v.estado===(recuperacion?"suspendido":"pendiente_aprobacion"))terminar("Listo",recuperacion?"Contraseña cambiada. Espera a que el propietario vuelva a activar tu cuenta.":"Registro recibido. Espera a que el propietario apruebe tu cuenta.","bien");
  else if(r.status===202||r.status>=500)terminar("Avisa al propietario","Puede que tu cuenta ya esté en revisión. Pregúntale antes de repetirlo.","espera");
  else decir("No se pudo. Revisa el teléfono y escribe otra vez la contraseña y el código. Si vuelve a pasar, pide otro enlace al propietario.");
 }catch{terminar("Avisa al propietario","Se cortó la conexión y no sabemos si llegó. Pregúntale antes de repetirlo.","espera");}
 finally{for(const k of ["clave","confirmacion","codigo"])$(k).value="";ocupado=false;boton.disabled=finalizado;boton.textContent=TEXTO;}
});
