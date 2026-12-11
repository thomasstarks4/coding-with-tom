import{r as m,j as e}from"./index-0zD9efng.js";function N(){const[g,u]=m.useState(!1),[o,b]=m.useState({name:"",address:"",dateTime:"",text:"",bgColor:"blue",personImage:null,favorImages:[null,null,null,null]}),p=["Top Left","Top Right","Bottom Left","Bottom Right"],c=t=>{const{name:a,value:r}=t.target;b(n=>({...n,[a]:r}))},h=(t,a,r=-1)=>{const n=t.target.files[0];if(n){const l=new FileReader;l.onloadend=()=>{b(i=>{if(a==="person")return{...i,personImage:l.result};const s=[...i.favorImages];return s[r]=l.result,{...i,favorImages:s}})},l.readAsDataURL(n)}},f=t=>{t.preventDefault(),u(!0)},x=()=>{const{name:t,address:a,dateTime:r,text:n,bgColor:l,personImage:i,favorImages:s}=o,d=["pink","yellow"].includes(l)?"text-gray-800":"text-white";return`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Birthday Invitation</title>
        <script src="https://cdn.tailwindcss.com"><\/script>
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans:ital,wght@0,100..900;1,100..900&display=swap" rel="stylesheet">
        <style>
          body { 
            display: flex; 
            justify-content: center; 
            align-items: center; 
            min-height: 100vh; 
            margin: 0; 
            background: #f3f4f6; 
            font-family: 'Noto Sans', sans-serif;
          }
          .invitation { 
            position: relative; 
            width: 500px; 
            height: 700px; 
            overflow: hidden; 
            -webkit-print-color-adjust: exact; 
            print-color-adjust: exact;
          }
          img { max-width: 100%; max-height: 100%; object-fit: contain; }
          .corner-img { width: 80px; height: 80px; position: absolute; }
          @media print {
            body { background: none; }
            .invitation { 
              box-shadow: none; 
              width: 100%; 
              height: auto; 
              -webkit-print-color-adjust: exact; 
              print-color-adjust: exact;
            }
          }
        </style>
      </head>
      <body>
        <div class="invitation bg-${l}-300 rounded-lg shadow-lg p-6 flex flex-col items-center justify-center text-center ${d}">
          ${i?`<img src="${i}" alt="Birthday Person" class="w-48 h-48 object-cover rounded-full mb-4 border-4 border-white mt-20" />`:'<div class="w-48 h-48 bg-gray-200 rounded-full mb-4 border-4 border-white"></div>'}
          <h1 class="text-4xl font-bold mb-2">${t||"Name"}</h1>
          <p class="text-lg mb-2">${a||"Address"}</p>
          <p class="text-lg mb-4">${r||"Date & Time"}</p>
          <p class="text-base mb-20" style="white-space: pre-wrap">${n||"Join us for a celebration!"}</p>
          ${s[0]?`<img src="${s[0]}" alt="Favor 1" class="corner-img top-2 left-2" />`:""}
          ${s[1]?`<img src="${s[1]}" alt="Favor 2" class="corner-img top-2 right-2" />`:""}
          ${s[2]?`<img src="${s[2]}" alt="Favor 3" class="corner-img bottom-2 left-2" />`:""}
          ${s[3]?`<img src="${s[3]}" alt="Favor 4" class="corner-img bottom-2 right-2" />`:""}
        </div>
      </body>
      </html>
    `},w=()=>{const t=x(),a=new Blob([t],{type:"text/html"}),r=URL.createObjectURL(a),n=window.open(r,"_blank");n&&(n.onload=()=>URL.revokeObjectURL(r))},v=()=>{const t=x(),a=window.open("","_blank");a&&(a.document.write(t),a.document.close(),a.onload=()=>{a.print(),a.onafterprint=()=>a.close()})},j=m.useMemo(()=>{const{name:t,address:a,dateTime:r,text:n,bgColor:l,personImage:i,favorImages:s}=o,d=["pink","yellow"].includes(l)?"text-gray-800":"text-white";return e.jsxs("div",{className:`relative invitation ${l==="blue"?"bg-blue-300":""} ${l==="red"?"bg-red-300":""} ${l==="green"?"bg-green-300":""} ${l==="pink"?"bg-pink-300 text-white":""} ${l==="purple"?"bg-purple-300":""} ${l==="yellow"?"bg-yellow-300 text-white":""} rounded-lg shadow-lg p-6 w-full max-w-md mx-auto flex flex-col items-center justify-center text-center ${d}`,children:[i?e.jsx("img",{src:i,alt:"Birthday Person",className:"w-48 h-48 object-cover rounded-full mb-4 border-4 border-white"}):e.jsx("div",{className:"w-48 h-48 bg-gray-200 rounded-full mb-4 border-4 border-white"}),e.jsx("h1",{className:"text-4xl font-bold mb-2",children:t||"Name"}),e.jsx("p",{className:"text-lg mb-2",children:a||"Address"}),e.jsx("p",{className:"text-lg mb-4",children:r||"Date & Time"}),e.jsx("p",{className:"text-base mb-20 whitespace-pre-wrap",children:n||"Join us for a celebration!"}),s[0]&&e.jsx("img",{src:s[0],alt:"Favor 1",className:"absolute top-2 left-2 w-20 h-20 object-contain"}),s[1]&&e.jsx("img",{src:s[1],alt:"Favor 2",className:"absolute top-2 right-2 w-20 h-20 object-contain"}),s[2]&&e.jsx("img",{src:s[2],alt:"Favor 3",className:"absolute bottom-2 left-2 w-20 h-20 object-contain"}),s[3]&&e.jsx("img",{src:s[3],alt:"Favor 4",className:"absolute bottom-2 right-2 w-20 h-20 object-contain"})]})},[o]);return e.jsx("div",{className:" bg-gray-100 flex items-center justify-center p-4 text-black",children:g?e.jsxs("div",{className:"w-full max-w-md mx-auto",children:[e.jsx("h2",{className:"text-2xl font-bold mb-4 text-center",children:"Invitation Preview"}),j,e.jsxs("div",{className:"mt-6 flex gap-4 justify-center",children:[e.jsx("button",{onClick:w,className:"bg-green-500 text-white px-4 py-2 rounded-md hover:bg-green-600",children:"View Invitation"}),e.jsx("button",{onClick:()=>u(!1),className:"bg-yellow-500 text-white px-4 py-2 rounded-md hover:bg-yellow-600",children:"Edit Invitation"}),e.jsx("button",{onClick:v,className:"bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600",children:"Print Invitation"})]})]}):e.jsxs("form",{onSubmit:f,className:"bg-white rounded-lg shadow-md p-6 w-1/2",children:[e.jsx("h2",{className:"text-2xl font-bold mb-4 text-center ",children:"Create Your Birthday Invitation!"}),e.jsxs("div",{className:"mb-4 p-2 w-1/2",children:[e.jsx("label",{className:"font-semibold block text-gray-700 mb-1",htmlFor:"name",children:"Birthday Person's Name"}),e.jsx("input",{type:"text",id:"name",name:"name",placeholder:"Who's Birthday is it?",value:o.name,onChange:c,className:"w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500",required:!0})]}),e.jsxs("div",{className:"mb-4 p-2 w-1/2",children:[e.jsx("label",{className:"font-semibold block text-gray-700 mb-1",htmlFor:"address",children:"Party Address"}),e.jsx("input",{type:"text",id:"address",name:"address",placeholder:"123 Main Street, Townsville, NY",value:o.address,onChange:c,className:"w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500",required:!0})]}),e.jsxs("div",{className:"mb-4 p-2 w-1/2",children:[e.jsx("label",{className:"font-semibold block text-gray-700 mb-1",htmlFor:"dateTime",children:"Date & Time"}),e.jsx("input",{type:"text",id:"dateTime",name:"dateTime",placeholder:"Friday, May 23rd @ 3:00 PM",value:o.dateTime,onChange:c,className:"w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500",required:!0})]}),e.jsxs("div",{className:"mb-4 p-2 w-1/2",children:[e.jsx("label",{className:"font-semibold block text-gray-700 mb-1",htmlFor:"text",children:"Invitation Text"}),e.jsx("textarea",{id:"text",name:"text",placeholder:"You're invited to my Birthday party! We have such an amazing list of activites planned including...",value:o.text,onChange:c,className:"w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500",rows:"3"})]}),e.jsxs("div",{className:"mb-4 p-2 w-1/2",children:[e.jsx("label",{className:"font-semibold block text-gray-700 mb-1",htmlFor:"bgColor",children:"Background Color"}),e.jsxs("select",{id:"bgColor",name:"bgColor",value:o.bgColor,onChange:c,className:"w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500",children:[e.jsx("option",{value:"blue",children:"Blue"}),e.jsx("option",{value:"green",children:"Green"}),e.jsx("option",{value:"red",children:"Red"}),e.jsx("option",{value:"pink",children:"Pink"}),e.jsx("option",{value:"purple",children:"Purple"}),e.jsx("option",{value:"yellow",children:"Yellow"})]})]}),e.jsxs("div",{className:"mb-4 p-2  w-1/2",children:[e.jsx("label",{className:"font-semibold block text-gray-700 mb-1",children:"Birthday Person's Picture"}),e.jsx("input",{type:"file",accept:"image/*",onChange:t=>h(t,"person"),className:"w-full p-2 border rounded-md"}),o.personImage&&e.jsxs("div",{className:"mt-2 flex items-center justify-center",children:[e.jsx("img",{src:o.personImage,alt:"Selected Person",className:"w-12 h-12 object-cover rounded-full mr-2"}),e.jsx("span",{className:"text-sm text-gray-600",children:"Image selected"})]})]}),e.jsxs("div",{className:"mb-4 p-2  w-1/2",children:[e.jsx("label",{className:"font-semibold block text-gray-700 mb-1",children:"Party Favor Images (4 Corners)"}),[0,1,2,3].map(t=>e.jsxs("div",{className:"mb-2",children:[e.jsxs("span",{className:"font-semibold text-gray-500 text-sm",children:[p[t]," Corner"]}),e.jsx("input",{type:"file",accept:"image/*",onChange:a=>h(a,"favor",t),className:"w-full p-2 border rounded-md"}),o.favorImages[t]&&e.jsxs("div",{className:"mt-2 flex items-center justify-center",children:[e.jsx("img",{src:o.favorImages[t],alt:`Favor ${t+1}`,className:"w-12 h-12 object-cover rounded-full mr-2"}),e.jsx("span",{className:"text-sm text-gray-600",children:"Image selected"})]})]},t))]}),e.jsx("button",{type:"submit",className:"w-full bg-blue-500 text-white p-2 rounded-md hover:bg-blue-600",children:"Create Invitation!"})]})})}export{N as default};
