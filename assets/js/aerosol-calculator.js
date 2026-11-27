(function(root){
  "use strict";
  const K_B=1.380649e-23,R=8.314462618,M_AIR=0.0289652,G=9.80665,RHO0=1000;
  const lengthFactor={nm:1e-9,um:1e-6,mm:1e-3,cm:1e-2,m:1};
  const toLength=(v,u)=>v*lengthFactor[u];
  const toDensity=(v,u)=>u==="gcm3"?v*1000:v;
  const toViscosity=(v,u)=>u==="uPas"?v*1e-6:v;
  const toTemp=(v,u)=>u==="C"?v+273.15:v;
  const toPressure=(v,u)=>u==="kPa"?v*1000:u==="atm"?v*101325:v;
  const toTime=(v,u)=>u==="min"?v*60:u==="h"?v*3600:v;
  const toVelocity=(v,u)=>u==="cms"?v/100:v;
  function positive(v,name,allowZero=false){v=Number(v);if(!Number.isFinite(v)||(allowZero?v<0:v<=0))throw new Error(name+" must be "+(allowZero?"zero or positive.":"greater than zero."));return v}
  function temperatureK(v,u){const T=toTemp(Number(v),u);if(!Number.isFinite(T)||T<=0)throw new Error("Temperature must be above absolute zero.");return T}
  function viscosityAir(T){return 1.716e-5*Math.pow(T/273.15,1.5)*(273.15+111)/(T+111)}
  function meanFreePath(T,P){const mu=viscosityAir(T);return {mu,lambda:(mu/P)*Math.sqrt(Math.PI*R*T/(2*M_AIR))}}
  function cc(d,lambda){return 1+(2*lambda/d)*(1.257+0.4*Math.exp(-1.1*d/(2*lambda)))}
  function fmt(x,digits=4){if(!Number.isFinite(x))return "—";const a=Math.abs(x);if((a>0&&a<1e-3)||a>=1e5)return x.toExponential(3);return x.toLocaleString("en-US",{maximumSignificantDigits:digits})}
  function bestLength(m){const a=Math.abs(m);if(a<1e-6)return fmt(m*1e9)+" nm";if(a<1e-3)return fmt(m*1e6)+" µm";if(a<1)return fmt(m*1e3)+" mm";return fmt(m)+" m"}
  const api={
    viscosityAir,meanFreePath,cc,
    settling(d,rho,mu,lambda,T=293.15,P=101325){const C=cc(d,lambda),rhoAir=P*M_AIR/(R*T),v=(rho-rhoAir)*G*d*d*C/(18*mu),Re=rhoAir*Math.abs(v)*d/mu;return {C,rhoAir,v,Re}},
    inertia(d,rho,mu,lambda,U,L){const C=cc(d,lambda),tau=rho*d*d*C/(18*mu);return {C,tau,stopping:tau*U,Stk:tau*U/L}},
    diffusion(d,T,mu,lambda,t){const C=cc(d,lambda),D=K_B*T*C/(3*Math.PI*mu*d);return {C,D,rms1:Math.sqrt(2*D*t),rms3:Math.sqrt(6*D*t)}},
    aerodynamic(d,rho,shape,lambda){const target=d*d*cc(d,lambda)*rho/(RHO0*shape);let lo=d*1e-5,hi=d*1e3;for(let i=0;i<160;i++){const mid=(lo+hi)/2, val=mid*mid*cc(mid,lambda);if(val<target)lo=mid;else hi=mid}const da=(lo+hi)/2;return {da,Cp:cc(d,lambda),Ca:cc(da,lambda)}},
    sphere(d,rho,N){const volume=Math.PI*d*d*d/6,area=Math.PI*d*d,mass=rho*volume;return {volume,area,mass,massConc:mass*N,areaConc:area*N}},
    lognormal(cmd,gsd){const l=Math.log(gsd);return {mmd:cmd*Math.exp(3*l*l),mean:cmd*Math.exp(0.5*l*l),d16:cmd/gsd,d84:cmd*gsd}}
  };
  root.AerosolCalc=api;
  if(typeof document==="undefined")return;
  function values(form){return Object.fromEntries(new FormData(form).entries())}
  function show(card,title,value,details,warning=""){const r=card.querySelector(".calc-result");r.classList.remove("error");r.innerHTML="<span>"+title+"</span><strong>"+value+"</strong><small>"+details+"</small>"+(warning?"<em>"+warning+"</em>":"")}
  function fail(card,e){const r=card.querySelector(".calc-result");r.classList.add("error");r.innerHTML="<span>Check the inputs</span><strong>Unable to calculate</strong><small>"+e.message+"</small>"}
  const handlers={
    mfp(v){const T=temperatureK(v.temperature,v.temperatureUnit),P=positive(toPressure(v.pressure,v.pressureUnit),"Pressure"),x=api.meanFreePath(T,P);return ["Mean free path",fmt(x.lambda*1e9)+" nm","Air viscosity: "+fmt(x.mu,5)+" Pa·s · Temperature: "+fmt(T)+" K"]},
    cc(v){const d=positive(toLength(v.diameter,v.diameterUnit),"Particle diameter"),l=positive(toLength(v.lambda,v.lambdaUnit),"Mean free path"),C=api.cc(d,l),Kn=2*l/d;return ["Cunningham factor, Cc",fmt(C,6),"Particle Knudsen number (2λ/dp): "+fmt(Kn,5)+(Kn<0.01?" · Continuum regime":Kn>10?" · Free-molecular range":" · Slip/transition effects present")]},
    settling(v){const d=positive(toLength(v.diameter,v.diameterUnit),"Particle diameter"),rho=positive(toDensity(v.density,v.densityUnit),"Particle density"),mu=positive(toViscosity(v.viscosity,v.viscosityUnit),"Viscosity"),l=positive(toLength(v.lambda,v.lambdaUnit),"Mean free path"),x=api.settling(d,rho,mu,l);return ["Terminal settling velocity",fmt(x.v,5)+" m/s",fmt(x.v*100)+" cm/s · Cc: "+fmt(x.C,5)+" · Re: "+fmt(x.Re,4),x.Re>=1?"Re ≥ 1: Stokes' law may not be valid; use a drag-corrected solution.":"Stokes regime check: Re < 1."]},
    inertia(v){const d=positive(toLength(v.diameter,v.diameterUnit),"Particle diameter"),rho=positive(toDensity(v.density,v.densityUnit),"Particle density"),mu=positive(toViscosity(v.viscosity,v.viscosityUnit),"Viscosity"),l=positive(toLength(v.lambda,v.lambdaUnit),"Mean free path"),U=positive(toVelocity(v.velocity,v.velocityUnit),"Velocity",true),L=positive(toLength(v.length,v.lengthUnit),"Characteristic length"),x=api.inertia(d,rho,mu,l,U,L);return ["Particle relaxation time",fmt(x.tau,5)+" s","Stopping distance: "+bestLength(x.stopping)+" · Stokes number: "+fmt(x.Stk,5)+" · Cc: "+fmt(x.C,5),x.Stk<0.1?"Low Stk: the particle tends to follow the gas streamline.":x.Stk>1?"Stk > 1: inertial departure from streamlines is likely.":"Intermediate particle inertia."]},
    diffusion(v){const d=positive(toLength(v.diameter,v.diameterUnit),"Particle diameter"),T=temperatureK(v.temperature,v.temperatureUnit),mu=positive(toViscosity(v.viscosity,v.viscosityUnit),"Viscosity"),l=positive(toLength(v.lambda,v.lambdaUnit),"Mean free path"),t=positive(toTime(v.time,v.timeUnit),"Time",true),x=api.diffusion(d,T,mu,l,t);return ["Brownian diffusion coefficient",fmt(x.D,5)+" m²/s","1D RMS displacement: "+bestLength(x.rms1)+" · 3D RMS displacement: "+bestLength(x.rms3)+" · Cc: "+fmt(x.C,5)]},
    aerodynamic(v){const d=positive(toLength(v.diameter,v.diameterUnit),"Physical diameter"),rho=positive(toDensity(v.density,v.densityUnit),"Particle density"),shape=positive(v.shape,"Shape factor"),l=positive(toLength(v.lambda,v.lambdaUnit),"Mean free path");if(shape<1)throw new Error("Dynamic shape factor must be at least 1.");const x=api.aerodynamic(d,rho,shape,l);return ["Aerodynamic diameter",bestLength(x.da),"Cc(dp): "+fmt(x.Cp,5)+" · Cc(da): "+fmt(x.Ca,5)+" · χ: "+fmt(shape,4)]},
    sphere(v){const d=positive(toLength(v.diameter,v.diameterUnit),"Particle diameter"),rho=positive(toDensity(v.density,v.densityUnit),"Particle density"),rawN=positive(v.concentration,"Number concentration",true),N=v.concentrationUnit==="cm3"?rawN*1e6:rawN,x=api.sphere(d,rho,N);return ["Single-particle mass",fmt(x.mass*1e15,5)+" pg","Volume: "+fmt(x.volume*1e18,5)+" µm³ · Surface area: "+fmt(x.area*1e12,5)+" µm² · Mass concentration: "+fmt(x.massConc*1e9,5)+" µg/m³ · Area concentration: "+fmt(x.areaConc,5)+" m²/m³"]},
    lognormal(v){const cmd=positive(toLength(v.cmd,v.diameterUnit),"CMD"),gsd=positive(v.gsd,"GSD");if(gsd<1)throw new Error("GSD must be at least 1.");const x=api.lognormal(cmd,gsd),unit=v.diameterUnit,scale=1/lengthFactor[unit],symbol=unit==="nm"?"nm":"µm";return ["Mass median diameter",fmt(x.mmd*scale,5)+" "+symbol,"Arithmetic mean diameter: "+fmt(x.mean*scale,5)+" "+symbol+" · d16: "+fmt(x.d16*scale,5)+" "+symbol+" · d84: "+fmt(x.d84*scale,5)+" "+symbol]}
  };
  document.querySelectorAll("[data-calculator]").forEach(card=>{const form=card.querySelector("form"),run=()=>{try{const out=handlers[card.dataset.calculator](values(form));show(card,...out)}catch(e){fail(card,e)}};form.addEventListener("submit",e=>{e.preventDefault();run()});form.addEventListener("input",()=>card.querySelector(".calc-result").classList.remove("error"));run()});
})(typeof globalThis!=="undefined"?globalThis:this);
