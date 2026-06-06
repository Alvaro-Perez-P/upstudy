// ==========================================
// CONFIGURACIÓN DE LA API DE GEMINI
// ==========================================
const GEMINI_API_KEY = "AQ.Ab8RN6LEl4fjmdKNuKqFbwENSOP1Z1NeHTonh6jhivP7dlFtSg"; 
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

// ==========================================
// SECCIÓN 1: EXAMEN IA (LÓGICA REAL CON GEMINI)
// ==========================================

async function sendExam() {
  const input = document.getElementById("examInput");
  if (!input) return;
  
  const tema = input.value.trim();
  if (!tema) return;

  const examWelcome = document.getElementById("examWelcome");
  if (examWelcome) examWelcome.classList.add("hidden");
  
  const examList = document.getElementById("examList");
  if (examList) examList.classList.remove("hidden");

  const loadingDiv = document.createElement("div");
  loadingDiv.id = "exam-loading";
  loadingDiv.className = "text-zinc-500 italic text-sm border-l-2 border-zinc-500 pl-3 py-1 animate-pulse";
  loadingDiv.innerText = `La IA está diseñando tu examen sobre "${tema}"...`;
  if (examList) examList.appendChild(loadingDiv);

  input.value = "";
  input.style.height = "auto";

  try {
    const prompt = `Genera un examen de tipo test sobre el tema: "${tema}". 
    Debe contener exactamente 3 preguntas. 
    Devuelve ÚNICAMENTE un objeto JSON con la siguiente estructura, sin bloques de código markdown (\`\`\`json), ni texto antes o después:
    {
      "tema": "${tema}",
      "preguntas": [
        {
          "enunciado": "Pregunta 1...",
          "opciones": ["Opción A", "Opción B", "Opción C", "Opción D"],
          "correcta": 0
        }
      ]
    }
    La propiedad "correcta" debe ser el índice numérico (0, 1, 2 o 3) de la opción que es correcta. Asegúrate de que las preguntas sean rigurosas.`;

    const response = await fetch(GEMINI_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    const data = await response.json();
    let textResponse = data.candidates[0].content.parts[0].text;
    textResponse = textResponse.replace(/```json|```/g, "").trim();

    const examenJSON = JSON.parse(textResponse);
    loadingDiv.remove();
    renderizarExamenAutomatico(examenJSON);
  } catch (error) {
    console.error("Error generando el examen:", error);
    if (loadingDiv) {
      loadingDiv.innerText = "❌ Hubo un error al generar el examen. Inténtalo de nuevo.";
    }
  }
}

function renderizarExamenAutomatico(examen) {
  const examList = document.getElementById("examList");
  if (!examList) return;

  const examCard = document.createElement("div");
  examCard.className = "bg-[#121212] border border-zinc-800 rounded-2xl p-6 shadow-2xl animate-fade-in w-full mb-6";

  let htmlContenido = `
    <div class="flex justify-between items-center border-b border-zinc-800 pb-3 mb-5">
      <span class="text-xs font-bold tracking-widest text-red-500 uppercase">Examen IA Generado</span>
      <span class="text-xs text-zinc-500 font-medium truncate max-w-[200px]">Materia: ${examen.tema}</span>
    </div>
    <form onsubmit="evaluarExamen(event, this, ${JSON.stringify(examen.preguntas).replace(/"/g, '&quot;')})">
      <div class="space-y-6">
  `;

  examen.preguntas.forEach((preg, indexPregunta) => {
    htmlContenido += `
      <div>
        <p class="text-sm font-semibold text-zinc-300 mb-3"><span class="text-zinc-500">${indexPregunta + 1}.</span> ${preg.enunciado}</p>
        <div class="grid grid-cols-1 gap-2 pl-4">
    `;

    preg.opciones.forEach((opcion, indexOpcion) => {
      htmlContenido += `
        <label class="flex items-center gap-3 bg-[#181818] border border-zinc-800/80 rounded-xl px-4 py-3 text-sm text-zinc-400 cursor-pointer hover:bg-[#1f1f1f] hover:border-zinc-700 transition">
          <input type="radio" name="pregunta-${indexPregunta}" value="${indexOpcion}" required class="accent-red-500 w-4 h-4">
          <span>${opcion}</span>
        </label>
      `;
    });

    htmlContenido += `
        </div>
      </div>
    `;
  });

  htmlContenido += `
      </div>
      <button type="submit" class="mt-6 w-full bg-[#e11d48] hover:bg-[#be123c] text-white font-bold text-sm py-3 rounded-xl transition shadow-lg shadow-red-900/20">
        Entregar y Corregir Examen
      </button>
    </form>
  `;

  examCard.innerHTML = htmlContenido;
  examList.appendChild(examCard);
  examCard.scrollIntoView({ behavior: "smooth", block: "end" });
}

function evaluarExamen(e, formulario, preguntas) {
  e.preventDefault();
  let aciertos = 0;

  preguntas.forEach((preg, index) => {
    const checkedInput = formulario.querySelector(`input[name="pregunta-${index}"]:checked`);
    const respuestaUsuario = checkedInput ? parseInt(checkedInput.value) : null;
    const opcionesLabels = formulario.querySelectorAll(`input[name="pregunta-${index}"]`);

    opcionesLabels.forEach((radio, idx) => {
      const contenedorOp = radio.parentElement;
      if (idx === preg.correcta) {
        contenedorOp.classList.add("border-emerald-500/50", "bg-emerald-950/20", "text-emerald-400");
      } else if (radio.checked && idx !== preg.correcta) {
        contenedorOp.classList.add("border-red-500/50", "bg-red-950/20", "text-red-400");
      }
      radio.disabled = true;
    });

    if (respuestaUsuario === preg.correcta) {
      aciertos++;
    }
  });

  const btnSubmit = formulario.querySelector('button[type="submit"]');
  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.innerText = `Resultado: ${aciertos} / ${preguntas.length} Aciertos`;
    btnSubmit.className = "mt-6 w-full bg-zinc-800 text-zinc-400 font-bold text-sm py-3 rounded-xl cursor-not-allowed text-center";
  }
}

// Soporte para la tecla Enter en el buscador de exámenes
function handleExamKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendExam();
  }
}

// Soporte para los botones de sugerencia de exámenes
function useExamSugg(btn) {
  const examInput = document.getElementById('examInput');
  if (examInput) {
    examInput.value = btn.innerText.trim();
    sendExam();
  }
}


// ==========================================
// SECCIÓN 2: LABORATORIO IA (RESPUESTAS Y CHAT)
// ==========================================
const respuestasLaboratorio = {
  tabla: `
    <div style="color: #818cf8; font-weight: bold; margin-bottom: 8px;">🧪 TABLA PERIÓDICA</div>
    <div style="overflow-x: auto; background: #18181b; border: 1px solid #27272a; border-radius: 8px; margin-top: 6px;">
      <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.85rem;">
        <thead>
          <tr style="background: #27272a; color: #a1a1aa; border-bottom: 1px solid #3f3f46;">
            <th style="padding: 8px 12px;">Sim.</th>
            <th style="padding: 8px 12px;">Elemento</th>
            <th style="padding: 8px 12px;">Nº Atómico</th>
            <th style="padding: 8px 12px;">Valencias</th>
          </tr>
        </thead>
        <tbody style="color: #e4e4e7;">
          <tr style="border-bottom: 1px solid #27272a;"><td style="padding: 8px 12px; font-weight: bold; color: #f87171;">H</td><td style="padding: 8px 12px;">Hidrógeno</td><td style="padding: 8px 12px;">1</td><td style="padding: 8px 12px;">+1, -1</td></tr>
          <tr style="border-bottom: 1px solid #27272a;"><td style="padding: 8px 12px; font-weight: bold; color: #fb923c;">O</td><td style="padding: 8px 12px;">Oxígeno</td><td style="padding: 8px 12px;">8</td><td style="padding: 8px 12px;">-2</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: bold; color: #60a5fa;">Fe</td><td style="padding: 8px 12px;">Hierro</td><td style="padding: 8px 12px;">26</td><td style="padding: 8px 12px;">+2, +3</td></tr>
        </tbody>
      </table>
    </div>`,
  mates: `
    <div style="color: #34d399; font-weight: bold; margin-bottom: 6px;">📐 FORMULARIO MATEMÁTICO</div>
    <div style="background: #18181b; border: 1px solid #27272a; padding: 10px; border-radius: 6px; font-family: monospace; font-size: 0.9rem; color: #f87171;">
      x = (-b ± √(b² - 4ac)) / 2a
    </div>`,
  fisica: `
    <div style="color: #fbbf24; font-weight: bold; margin-bottom: 6px;">⚡ LEY DE OHM</div>
    <div style="background: #18181b; border: 1px solid #27272a; padding: 12px; border-radius: 6px; font-family: monospace; text-align: center; color: #fbbf24; font-size: 1rem;">
      V = I · R
    </div>`,
  quimica: `
    <div style="color: #f472b6; font-weight: bold; margin-bottom: 6px;">🧪 REACCIONES</div>
    <div style="background: #18181b; border: 1px solid #27272a; padding: 10px; border-radius: 6px; font-family: monospace; font-size: 0.85rem; color: #34d399;">
      6CO₂ + 6H₂O + luz ➔ C₆H₁₂O₆ + 6O₂
    </div>`
};

function procesarEnvioLab() {
  // 1. Capturamos el elemento y validamos
  const input = document.getElementById('labInput');
  if (!input) return;

  // 2. Extraemos el texto limpio
  const query = input.value.trim();
  if (!query) return;

  // 3. Ocultamos la bienvenida si existe
  const bienvenido = document.getElementById('labWelcome');
  if (bienvenido) bienvenido.style.display = 'none';

  const listaMensajes = document.getElementById('labList');
  if (!listaMensajes) return;

  // 4. Inyectamos el mensaje del usuario
  listaMensajes.innerHTML += `
    <div class="message user">
      <div class="message-content">${query}</div>
    </div>
  `;

  // 5. Limpiamos el campo
  input.value = '';
  input.style.height = 'auto';

  // 6. Enrutamos la respuesta buscando en el objeto respuestasLaboratorio
  let respuesta = `<div style="color: #a1a1aa;">🔬 Procesando consulta en el laboratorio... Prueba con palabras como 'tabla', 'matemáticas', 'física' o 'química'.</div>`;
  const minusculas = query.toLowerCase();

  if (minusculas.includes('tabla') || minusculas.includes('elemento')) respuesta = respuestasLaboratorio.tabla;
  else if (minusculas.includes('mat') || minusculas.includes('ecuacion') || minusculas.includes('pitagoras')) respuesta = respuestasLaboratorio.mates;
  else if (minusculas.includes('ohm') || minusculas.includes('fisic')) respuesta = respuestasLaboratorio.fisica;
  else if (minusculas.includes('qui') || minusculas.includes('reacc')) respuesta = respuestasLaboratorio.quimica;

  // 7. Respuesta simulada del Bot con scroll dinámico hacia abajo
  setTimeout(() => {
    listaMensajes.innerHTML += `
      <div class="message bot">
        <div class="message-content">${respuesta}</div>
      </div>
    `;
    const contenedorScroll = document.getElementById('labWrap');
    if (contenedorScroll) contenedorScroll.scrollTop = contenedorScroll.scrollHeight;
  }, 300);

  const contenedorScroll = document.getElementById('labWrap');
  if (contenedorScroll) contenedorScroll.scrollTop = contenedorScroll.scrollHeight;
}

// Escucha de teclado para el laboratorio
function handleLabKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    procesarEnvioLab();
  }
}

// Procesar texto de los botones sugeridos
function procesarSugerenciaLab(textoSugerencia) {
  const labInput = document.getElementById('labInput');
  if (labInput) {
    labInput.value = textoSugerencia;
    procesarEnvioLab();
  }
}