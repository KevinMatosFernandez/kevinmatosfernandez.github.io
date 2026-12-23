// Candidato: requiere hosting HTTPS mismo origen y gateway /api/acceso/registro.
const form=document.getElementById("registro"),estado=document.getElementById("estado"),boton=document.getElementById("enviar");

const fragment=new URLSearchParams(location.hash.slice(1));
const id=fragment.get("id"),token=fragment.get("token"),modo=fragment.get("modo"),recuperacion=modo==="recuperacion";
const fields=recuperacion?["telefono","clave","confirmacion","codigo"]:["nombre","telefono","clave","confirmacion","codigo"];
if(recuperacion){document.getElementById("titulo").textContent="Recupera tu cuenta";document.getElementById("nombre-label").hidden=true;const nombre=document.getElementById("nombre");nombre.hidden=true;nombre.disabled=true;nombre.required=false;boton.textContent="Actualizar credenciales";document.getElementById("nota").textContent="Tu cuenta seguirá suspendida hasta que el propietario autorice su reactivación.";}
const valido=(modo===null||recuperacion)&&[...fragment.keys()].length===(recuperacion?3:2)&&fragment.getAll("id").length===1&&fragment.getAll("token").length===1&&fragment.getAll("modo").length===(recuperacion?1:0)&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id||"")&&/^[a-f0-9]{64}$/.test(token||"");
history.replaceState(null,"",location.pathname);
let ocupado=false,finalizado=false;
// Un enlace nuevo en esta pestaña debe invalidar los datos de la invitación anterior.
window.addEventListener("hashchange",()=>{finalizado=true;boton.disabled=true;location.reload();});
boton.disabled=!valido;
if(!valido)estado.textContent="Abre el enlace original que te entregó el propietario.";
form.addEventListener("submit",async e=>{
 e.preventDefault();if(!valido||ocupado||finalizado)return;
 const data=Object.fromEntries(fields.map(k=>[k,document.getElementById(k).value]));
 if(data.clave!==data.confirmacion){estado.textContent="Las contraseñas no coinciden.";return;}
 ocupado=true;boton.disabled=true;estado.textContent="Enviando registro…";
 try{
 const r=await fetch("https://pyxjppzlfgmxivcfwkgv.supabase.co/functions/v1/diez67-acceso-dev/"+(recuperacion?"recuperacion":"registro"),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id,token,...data}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(30000)});
 const v=await r.json();
 if(r.ok&&v.ok===true&&v.estado===(recuperacion?"suspendido":"pendiente_aprobacion")){finalizado=true;estado.textContent=recuperacion?"Credenciales actualizadas. Espera la reactivación del propietario.":"Registro recibido. Espera la aprobación del propietario.";form.reset();}
 else if(r.status===202||r.status>=500){finalizado=true;estado.textContent="El registro podría estar en revisión. Contacta al propietario antes de repetirlo.";}
 else estado.textContent="No se pudo registrar. Comprueba el código y el teléfono. Si persiste, contacta al propietario.";
 }catch{finalizado=true;estado.textContent="No se pudo confirmar el resultado. Contacta al propietario antes de repetir el registro.";}
 finally{for(const k of ["clave","confirmacion","codigo"])document.getElementById(k).value="";ocupado=false;boton.disabled=finalizado;}
});
