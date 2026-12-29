const edge = (x) => (x<=0?0:x>=1?1:x*x*(3-2*x));
// Baño de oro: el morado pasa a dorado, el negro se templa y la piel iluminada en morado recupera su color
export function gild(d) {for(let i=0;i<d.length;i+=4){ if(!d[i+3])continue;
 let R=d[i],G=d[i+1],B=d[i+2];const hi=Math.max(R,G,B),lo=Math.min(R,G,B),k=hi-lo,h=k?60*(hi===R?((G-B)/k+6)%6:hi===G?(B-R)/k+2:(R-G)/k+4):0;
 const w=edge((h-215)/20)*edge((318-h)/26)*edge((k-3)/22),s=edge((h-292)/26)*edge(k/30),l=0.35*R+0.5*G+0.15*B;
 if(s){B+=(Math.min(B,G*0.86+4)-B)*s;G+=(Math.max(G,R*0.62)-G)*s*0.5;}
 if(w){const v=Math.min(255,hi*(1+0.5*edge(hi/110))),q=lo/hi;R+=(v-R)*w;G+=(v*(0.5+0.36*q+0.15*v/255)-G)*w;B+=(v*(0.1+0.74*q)-B)*w;}
 const n=edge((70-hi)/60)*(1-w);if(n){R+=(hi*1.12+3-R)*n;G+=(hi*0.86+1-G)*n;B+=(hi*0.5-B)*n;}
 d[i]=R;d[i+1]=G;d[i+2]=B;}}
