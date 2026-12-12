window.CHESTNUT={"model": "assets/duplex-1.glb", "overview": "assets/site-render.jpg", "render": "assets/duplex-1-street.jpg", "site": "assets/site-fit.svg", "plan": "assets/duplex-1-plan.jpg", "refs": {"map": "assets/ref-map.jpg", "inside": "assets/ref-inside.jpg", "side": "assets/ref-side.jpg", "rear": "assets/ref-rear.jpg", "roof": "assets/ref-roof.jpg"}};

// Where the host cannot serve .glb files (the Claude artifact), the model ships
// base64-embedded in duplex-1-glb.js and loads from a blob URL instead.
if(window.CHESTNUT_GLB_B64){const s=atob(window.CHESTNUT_GLB_B64),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);window.CHESTNUT.model=URL.createObjectURL(new Blob([a],{type:'model/gltf-binary'}));}
