// app.js

const KEY_ALMACENAMIENTO = 'datos_gesconwil_global'; 
let seccionActual = 'comunidades'; // La sección inicial debe ser la de selección de comunidad

// --- NUEVA ESTRUCTURA GLOBAL ---
let datosGlobales = {
    nextFincaId: 1, // Contador global para asegurar ID únicos de comunidades
    fincas: [],     // Array de todas las comunidades
    fincaActivaId: null // ID de la comunidad actualmente seleccionada
};

// --- HELPERS PARA ACCEDER A LA COMUNIDAD ACTIVA ---

/**
 * Devuelve el objeto de la finca (comunidad) actualmente activa.
 * @returns {Object|null} El objeto de la finca o null si no hay ninguna seleccionada.
 */
function getFincaActiva() {
    // Busca la finca cuyo ID coincida con el fincaActivaId
    return datosGlobales.fincas.find(f => f.id === datosGlobales.fincaActivaId) || null;
}

// --- CORE: GUARDADO Y CARGA LOCAL ---

/**
 * Guarda el objeto datosGlobales completo en LocalStorage.
 * @param {boolean} [explicit=false] - Si es un guardado explícito del usuario.
 */
function guardarDatosLocal(explicit = false) {
    try {
        const datosJSON = JSON.stringify(datosGlobales);
        localStorage.setItem(KEY_ALMACENAMIENTO, datosJSON);
        if (explicit) {
            alert("Datos guardados exitosamente en tu navegador.");
        }
        console.log("Datos globales guardados automáticamente en el navegador.");
    } catch (e) {
        console.error("Error al guardar datos en LocalStorage:", e);
        if (explicit) {
             alert("Error al intentar guardar los datos.");
        }
    }
}

/**
 * Carga los datos del LocalStorage al inicio.
 */
function cargarDatosLocal() {
    const datosGuardados = localStorage.getItem(KEY_ALMACENAMIENTO);
    if (datosGuardados) {
        try {
            const datosCargados = JSON.parse(datosGuardados);
            datosGlobales = datosCargados;
            console.log("Datos globales cargados exitosamente desde el navegador.");

            // Asegurar la continuidad de IDs si se carga un backup antiguo o se añade uno nuevo
            datosGlobales.nextFincaId = datosGlobales.fincas.reduce((max, f) => Math.max(max, f.id), 0) + 1;

        } catch (e) {
            console.error("Error al parsear los datos guardados:", e);
        }
    }

    // Si hay comunidades, seleccionar la primera si no hay ninguna activa o la activa ya no existe.
    if (datosGlobales.fincas.length > 0) {
        if (!datosGlobales.fincaActivaId || !getFincaActiva()) {
            datosGlobales.fincaActivaId = datosGlobales.fincas[0].id;
        }
        mostrarSeccion(seccionActual); 
    } else {
        // Forzar a la sección de comunidades si no hay ninguna creada
        mostrarSeccion('comunidades');
    }

    actualizarSelectorComunidades();
    actualizarInterfazComunidad();
}

/**
 * Actualiza la información de la interfaz (título, selector, y estado de navegación)
 */
function actualizarInterfazComunidad() {
    const finca = getFincaActiva();
    const selector = document.getElementById('finca-selector');
    const headerTitle = document.getElementById('finca-activa-nombre');

    if (finca) {
        document.title = `GesConWIL - ${finca.nombre}`;
        headerTitle.textContent = finca.nombre;
        selector.value = finca.id; // Asegura que el selector muestre la correcta

        // Habilitar botones de navegación (excepto comunidades y backup)
        document.querySelectorAll('nav button').forEach(btn => {
            if(btn.textContent !== 'Comunidades' && btn.textContent !== 'Copia de Seguridad') {
                btn.disabled = false;
                btn.style.opacity = '1';
            }
        });
        
        // Refrescar todas las tablas con datos de la comunidad activa
        actualizarTablaPropietarios();
        actualizarContabilidad();
    } else {
        document.title = `GesConWIL - Sin Comunidad Seleccionada`;
        headerTitle.textContent = "Selecciona una Comunidad";
        
        // Limpiar todas las tablas
        document.querySelector('#tabla-propietarios tbody').innerHTML = '';
        document.querySelector('#tabla-movimientos tbody').innerHTML = '';
        
        // Deshabilitar navegación
        document.querySelectorAll('nav button').forEach(btn => {
            if(btn.textContent !== 'Comunidades' && btn.textContent !== 'Copia de Seguridad') {
                btn.disabled = true;
                btn.style.opacity = '0.5';
            }
        });
    }
    actualizarSelectorComunidades();
}

// --- GESTIÓN DE COMUNIDADES (NUEVO) ---

/**
 * Crea una nueva comunidad.
 */
function crearNuevaComunidad() {
    const nombre = prompt("Introduce el nombre de la nueva Comunidad/Finca:");
    if (!nombre || nombre.trim() === "") return;

    const nuevaFinca = {
        id: datosGlobales.nextFincaId++,
        nombre: nombre.trim(),
        nextPropietarioId: 1,
        nextMovimientoId: 1,
        saldoInicial: 0.00,
        propietarios: [],
        movimientos: []
    };

    datosGlobales.fincas.push(nuevaFinca);
    seleccionarComunidad(nuevaFinca.id); // Seleccionar la nueva y actualizar todo
    mostrarSeccion('contabilidad'); // Mover a la contabilidad de la nueva finca
    alert(`Comunidad "${nombre}" creada y seleccionada.`);
}

/**
 * Cambia la comunidad activa y refresca la interfaz.
 * @param {number|string} id - El ID (o string que representa el ID) de la finca a seleccionar.
 */
function seleccionarComunidad(id) {
    // Asegurarse de que el ID es un número, ya que viene de un <select> o botón
    const idNumerico = parseInt(id); 

    // Solo cambiar si el ID es diferente o si es la primera vez
    if (datosGlobales.fincaActivaId !== idNumerico) {
        datosGlobales.fincaActivaId = idNumerico;
        guardarDatosLocal();
        actualizarInterfazComunidad();
        mostrarSeccion(seccionActual); // Recargar la vista actual con los nuevos datos
    }
}

/**
 * Dibuja el selector de comunidades y la tabla de gestión.
 */
function actualizarSelectorComunidades() {
    const selector = document.getElementById('finca-selector');
    const tablaBody = document.querySelector('#tabla-comunidades tbody');
    
    // 1. DIBUJAR SELECTOR (Dropdown en la cabecera)
    selector.innerHTML = '';
    
    if (datosGlobales.fincas.length === 0) {
        selector.innerHTML = '<option value="">No hay comunidades</option>';
        tablaBody.innerHTML = '<tr><td colspan="3" style="text-align: center;">Usa el botón "Crear Nueva Comunidad" para empezar.</td></tr>';
        return;
    }

    datosGlobales.fincas.forEach(finca => {
        const option = document.createElement('option');
        option.value = finca.id;
        option.textContent = finca.nombre;
        if (finca.id === datosGlobales.fincaActivaId) {
            option.selected = true;
        }
        selector.appendChild(option);
    });

    // 2. DIBUJAR TABLA DE GESTIÓN
    tablaBody.innerHTML = '';
    datosGlobales.fincas.forEach(finca => {
        const fila = tablaBody.insertRow();
        fila.insertCell().textContent = finca.id;
        fila.insertCell().textContent = finca.nombre;
        
        const accionCell = fila.insertCell();
        
        // Botón Seleccionar (Útil en la tabla, aunque se duplique con el selector)
        const btnSeleccionar = document.createElement('button');
        btnSeleccionar.textContent = 'Seleccionar';
        btnSeleccionar.style.backgroundColor = '#007bff';
        btnSeleccionar.onclick = () => seleccionarComunidad(finca.id); 
        accionCell.appendChild(btnSeleccionar);
        
        // Botón Eliminar
        const btnEliminar = document.createElement('button');
        btnEliminar.textContent = 'Eliminar';
        btnEliminar.style.backgroundColor = 'red';
        btnEliminar.onclick = () => eliminarComunidad(finca.id); 
        accionCell.appendChild(btnEliminar);
    });
}

/**
 * Elimina una comunidad por su ID.
 * @param {number} id - El ID de la comunidad a eliminar.
 */
function eliminarComunidad(id) {
    const finca = datosGlobales.fincas.find(f => f.id === id);
    if (!finca) return;
    
    if (confirm(`¿Estás seguro de que quieres eliminar PERMANENTEMENTE la comunidad "${finca.nombre}"? Esta acción es irreversible y se perderán TODOS sus datos.`)) {
        datosGlobales.fincas = datosGlobales.fincas.filter(f => f.id !== id);
        
        // Si eliminamos la activa, seleccionamos la primera restante o null
        if (datosGlobales.fincaActivaId === id) {
            datosGlobales.fincaActivaId = datosGlobales.fincas.length > 0 ? datosGlobales.fincas[0].id : null;
            seccionActual = 'comunidades'; // Volver a la lista
        }
        
        guardarDatosLocal();
        actualizarInterfazComunidad();
        mostrarSeccion(seccionActual);
        alert(`Comunidad "${finca.nombre}" eliminada.`);
    }
}

// --- LÓGICA DE INTERFAZ GENERAL ---

/**
 * Muestra la sección de contenido solicitada y oculta las demás.
 */
function mostrarSeccion(idSeccion) {
    document.querySelectorAll('.contenido-seccion').forEach(seccion => {
        seccion.style.display = 'none';
    });

    const seccion = document.getElementById(`seccion-${idSeccion}`);
    if (seccion) {
        seccion.style.display = 'block';
        seccionActual = idSeccion;
    }

    if (idSeccion === 'informes') {
        generarLiquidacion();
    } else if (idSeccion === 'contabilidad') {
        actualizarContabilidad();
    } else if (idSeccion === 'comunidades') {
        actualizarSelectorComunidades(); // Refrescar la tabla de comunidades
    }
}

// --- LÓGICA DE PROPIETARIOS (ADAPTADA) ---

let editingPropietarioId = null; 

document.getElementById('form-propietario').addEventListener('submit', function(e) {
    e.preventDefault();

    const finca = getFincaActiva();
    if (!finca) {
        alert("Por favor, selecciona o crea una comunidad primero.");
        return;
    }

    const nombre = document.getElementById('prop-nombre').value.trim();
    const piso = document.getElementById('prop-piso').value.trim();
    const participacion = parseFloat(document.getElementById('prop-participacion').value);

    if (nombre && piso && !isNaN(participacion) && participacion >= 0 && participacion <= 1) {
        
        if (editingPropietarioId) {
            // Lógica de edición
            const index = finca.propietarios.findIndex(p => p.id === editingPropietarioId);
            if (index !== -1) {
                finca.propietarios[index].nombre = nombre;
                finca.propietarios[index].piso = piso;
                finca.propietarios[index].participacion = participacion;
            }
            alert(`Propietario ID ${editingPropietarioId} actualizado en ${finca.nombre}.`);
            cancelarEdicionPropietario();
        } else {
            // Lógica de nuevo propietario
            const nuevoPropietario = {
                id: finca.nextPropietarioId++,
                nombre: nombre,
                piso: piso,
                participacion: participacion
            };
            finca.propietarios.push(nuevoPropietario);
            alert(`Propietario ${nombre} añadido a ${finca.nombre}.`);
            this.reset();
        }

        guardarDatosLocal();
        actualizarTablaPropietarios();
    } else {
        alert("Por favor, rellena todos los campos correctamente.");
    }
});


function actualizarTablaPropietarios() {
    const finca = getFincaActiva();
    const tablaBody = document.querySelector('#tabla-propietarios tbody');
    tablaBody.innerHTML = ''; 
    
    if (!finca) return; // No hay tabla que actualizar si no hay finca

    finca.propietarios.forEach(p => {
        const fila = tablaBody.insertRow();
        fila.insertCell().textContent = p.id;
        fila.insertCell().textContent = p.nombre;
        fila.insertCell().textContent = p.piso;
        fila.insertCell().textContent = `${(p.participacion * 100).toFixed(2)}%`;

        const accionCell = fila.insertCell();
        
        // Botón Editar
        const btnEditar = document.createElement('button');
        btnEditar.textContent = 'Editar';
        btnEditar.onclick = () => editarPropietario(p.id); 
        accionCell.appendChild(btnEditar);

        // Botón Eliminar
        const btnEliminar = document.createElement('button');
        btnEliminar.textContent = 'Eliminar';
        btnEliminar.onclick = () => eliminarPropietario(p.id); 
        accionCell.appendChild(btnEliminar);
    });
}

function editarPropietario(id) {
    const finca = getFincaActiva();
    if (!finca) return;
    const propietario = finca.propietarios.find(p => p.id === id);
    if (!propietario) return;

    document.getElementById('prop-nombre').value = propietario.nombre;
    document.getElementById('prop-piso').value = propietario.piso;
    document.getElementById('prop-participacion').value = propietario.participacion;

    editingPropietarioId = id;
    document.getElementById('btn-submit-propietario').textContent = `Guardar Edición (ID: ${id})`;
    document.getElementById('btn-submit-propietario').style.backgroundColor = 'darkorange';
    document.getElementById('btn-cancelar-propietario').style.display = 'block';

    document.getElementById('seccion-propietarios').scrollIntoView({ behavior: 'smooth' });
}

function cancelarEdicionPropietario() {
    editingPropietarioId = null;
    document.getElementById('form-propietario').reset();
    document.getElementById('btn-submit-propietario').textContent = 'Añadir Propietario';
    document.getElementById('btn-submit-propietario').style.backgroundColor = '#007bff';
    document.getElementById('btn-cancelar-propietario').style.display = 'none';
}


function eliminarPropietario(id) {
    const finca = getFincaActiva();
    if (!finca) return;
    
    if (confirm("¿Estás seguro de que quieres eliminar este propietario?")) {
        finca.propietarios = finca.propietarios.filter(p => p.id !== id);
        guardarDatosLocal();
        actualizarTablaPropietarios();
        if (seccionActual === 'informes') {
            generarLiquidacion();
        }
    }
}


// --- LÓGICA DE CONTABILIDAD (ADAPTADA) ---

let editingMovimientoId = null;

function calcularSaldoActual() {
    const finca = getFincaActiva();
    if (!finca) return 0.00;
    
    let saldoMovimientos = 0;
    finca.movimientos.forEach(m => {
        if (m.tipo === 'Ingreso') {
            saldoMovimientos += m.cantidad;
        } else if (m.tipo === 'Gasto') {
            saldoMovimientos -= m.cantidad;
        }
    });
    return finca.saldoInicial + saldoMovimientos; 
}

function editarSaldoInicial() {
    const finca = getFincaActiva();
    if (!finca) return;

    const nuevoSaldo = prompt(`Introduce el nuevo Saldo Inicial actual de ${finca.nombre} (Valor actual: ${finca.saldoInicial.toFixed(2)} €):`);
    
    if (nuevoSaldo === null) return; 

    const saldoNumerico = parseFloat(nuevoSaldo);
    
    if (!isNaN(saldoNumerico)) {
        finca.saldoInicial = saldoNumerico;
        guardarDatosLocal(true);
        actualizarContabilidad();
        if (seccionActual === 'informes') {
            generarLiquidacion();
        }
        alert(`Saldo Inicial de ${finca.nombre} actualizado a ${finca.saldoInicial.toFixed(2)} €`);
    } else {
        alert("Valor no válido. Por favor, introduce un número.");
    }
}


document.getElementById('form-movimiento').addEventListener('submit', function(e) {
    e.preventDefault();

    const finca = getFincaActiva();
    if (!finca) {
        alert("Por favor, selecciona o crea una comunidad primero.");
        return;
    }

    const tipo = document.getElementById('mov-tipo').value;
    const concepto = document.getElementById('mov-concepto').value.trim();
    const cantidad = parseFloat(document.getElementById('mov-cantidad').value);
    const fecha = document.getElementById('mov-fecha').value;

    if (tipo && concepto && !isNaN(cantidad) && cantidad > 0 && fecha) {

        if (editingMovimientoId) {
            // Lógica de edición
            const index = finca.movimientos.findIndex(m => m.id === editingMovimientoId);
            if (index !== -1) {
                finca.movimientos[index].fecha = fecha;
                finca.movimientos[index].tipo = tipo;
                finca.movimientos[index].concepto = concepto;
                finca.movimientos[index].cantidad = cantidad;
            }
            alert(`Movimiento ID ${editingMovimientoId} actualizado.`);
            cancelarEdicionMovimiento();
        } else {
            // Lógica de nuevo movimiento
            const nuevoMovimiento = {
                id: finca.nextMovimientoId++,
                fecha: fecha,
                tipo: tipo, 
                concepto: concepto,
                cantidad: cantidad
            };
            finca.movimientos.push(nuevoMovimiento);
            alert(`Movimiento de ${cantidad.toFixed(2)} € registrado en ${finca.nombre}.`);
            this.reset();
            document.getElementById('mov-tipo').value = "";
        }
        
        guardarDatosLocal();
        actualizarContabilidad();
        
        if (seccionActual === 'informes') {
            generarLiquidacion();
        }

    } else {
        alert("Por favor, revisa que todos los campos del movimiento estén rellenos correctamente.");
    }
});


function actualizarContabilidad() {
    const finca = getFincaActiva();
    const saldoTotal = calcularSaldoActual();
    
    // 1. Mostrar el Saldo Inicial y Saldo Total Actualizado
    const saldoInicialElemento = document.getElementById('saldo-inicial-display');
    const saldoTotalElemento = document.getElementById('saldo-actual');
    
    if (finca) {
        saldoInicialElemento.textContent = `${finca.saldoInicial.toFixed(2)} €`;
    } else {
        saldoInicialElemento.textContent = `0.00 €`;
    }
    
    saldoTotalElemento.textContent = `${saldoTotal.toFixed(2)} €`;
    saldoTotalElemento.style.color = saldoTotal < 0 ? 'red' : 'green';


    // 2. Aplicar Filtros (si la finca existe)
    const movimientosAConsiderar = finca ? finca.movimientos : [];
    
    const filtroConcepto = document.getElementById('filtro-concepto') ? 
                           document.getElementById('filtro-concepto').value.toLowerCase().trim() : '';
    const filtroTipo = document.getElementById('filtro-tipo') ? 
                       document.getElementById('filtro-tipo').value : '';
    
    const movimientosFiltrados = movimientosAConsiderar.filter(m => {
        const coincideConcepto = m.concepto.toLowerCase().includes(filtroConcepto);
        const coincideTipo = filtroTipo === '' || m.tipo === filtroTipo;
        return coincideConcepto && coincideTipo;
    });


    // 3. Actualizar la Tabla de Movimientos
    const tablaBody = document.querySelector('#tabla-movimientos tbody');
    tablaBody.innerHTML = '';

    // Ordenar los movimientos del más reciente al más antiguo
    const movimientosOrdenados = movimientosFiltrados.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    if (movimientosOrdenados.length === 0) {
        const fila = tablaBody.insertRow();
        const celda = fila.insertCell();
        celda.colSpan = 5;
        celda.textContent = finca ? "No se encontraron movimientos que coincidan con el filtro." : "No hay comunidad seleccionada.";
        celda.style.textAlign = 'center';
        return;
    }

    movimientosOrdenados.forEach(m => {
        const fila = tablaBody.insertRow();
        fila.insertCell().textContent = m.fecha;
        fila.insertCell().textContent = m.tipo;
        fila.insertCell().textContent = m.concepto;
        
        const cantidadCell = fila.insertCell();
        const signo = m.tipo === 'Gasto' ? '-' : '+';
        cantidadCell.textContent = `${signo} ${m.cantidad.toFixed(2)}`;
        cantidadCell.style.color = m.tipo === 'Gasto' ? 'red' : 'green';

        const accionCell = fila.insertCell();
        
        const btnEditar = document.createElement('button');
        btnEditar.textContent = 'Editar';
        btnEditar.onclick = () => editarMovimiento(m.id); 
        accionCell.appendChild(btnEditar);
        
        const btnEliminar = document.createElement('button');
        btnEliminar.textContent = 'Eliminar';
        btnEliminar.onclick = () => eliminarMovimiento(m.id); 
        accionCell.appendChild(btnEliminar);
    });
}

function cancelarEdicionMovimiento() {
    editingMovimientoId = null;
    document.getElementById('form-movimiento').reset();
    document.getElementById('mov-tipo').value = ""; 
    document.getElementById('btn-submit-movimiento').textContent = 'Registrar Movimiento';
    document.getElementById('btn-submit-movimiento').style.backgroundColor = '#007bff';
    document.getElementById('btn-cancelar-movimiento').style.display = 'none';
}

function editarMovimiento(id) {
    const finca = getFincaActiva();
    if (!finca) return;
    const movimiento = finca.movimientos.find(m => m.id === id);
    if (!movimiento) return;

    document.getElementById('mov-fecha').value = movimiento.fecha;
    document.getElementById('mov-tipo').value = movimiento.tipo;
    document.getElementById('mov-concepto').value = movimiento.concepto;
    document.getElementById('mov-cantidad').value = movimiento.cantidad;

    editingMovimientoId = id;
    document.getElementById('btn-submit-movimiento').textContent = `Guardar Edición (ID: ${id})`;
    document.getElementById('btn-submit-movimiento').style.backgroundColor = 'darkorange';
    document.getElementById('btn-cancelar-movimiento').style.display = 'block';

    document.getElementById('seccion-contabilidad').scrollIntoView({ behavior: 'smooth' });
}


function eliminarMovimiento(id) {
    const finca = getFincaActiva();
    if (!finca) return;

    if (confirm("¿Estás seguro de que quieres eliminar este movimiento? Esto afectará el saldo contable.")) {
        finca.movimientos = finca.movimientos.filter(m => m.id !== id);
        guardarDatosLocal();
        actualizarContabilidad();
        if (seccionActual === 'informes') {
            generarLiquidacion();
        }
    }
}


// --- LÓGICA DE INFORMES / LIQUIDACIÓN (ADAPTADA) ---

function generarLiquidacion() {
    const finca = getFincaActiva();
    const tablaBody = document.querySelector('#tabla-liquidacion tbody');
    tablaBody.innerHTML = ''; 

    const saldoLiquidacionElemento = document.getElementById('saldo-liquidacion');
    const accionElemento = document.getElementById('accion-liquidacion');
    
    if (!finca) {
        saldoLiquidacionElemento.textContent = `0.00 €`;
        accionElemento.textContent = 'Por favor, selecciona una comunidad.';
        return;
    }
    
    const saldoTotal = calcularSaldoActual(); 
    

    saldoLiquidacionElemento.textContent = `${saldoTotal.toFixed(2)} €`;
    saldoLiquidacionElemento.style.color = saldoTotal < 0 ? 'red' : 'green';

    let accion = '';
    if (saldoTotal > 0) {
        accion = `Superávit: Distribuir a favor (devolver) a los propietarios de ${finca.nombre}.`;
    } else if (saldoTotal < 0) {
        accion = `Déficit: Recaudar (cobrar) de los propietarios de ${finca.nombre}.`;
    } else {
        accion = 'Saldo cero: No se requiere acción de liquidación.';
    }
    accionElemento.textContent = accion;

    if (finca.propietarios.length === 0) {
        // Mostrar mensaje en la tabla si no hay propietarios
        const fila = tablaBody.insertRow();
        const celda = fila.insertCell();
        celda.colSpan = 4;
        celda.textContent = "No hay propietarios registrados para esta comunidad.";
        celda.style.textAlign = 'center';
        return; 
    }

    finca.propietarios.forEach(p => {
        const cuota = saldoTotal * p.participacion; 
        
        const fila = tablaBody.insertRow();
        fila.insertCell().textContent = p.piso;
        fila.insertCell().textContent = p.nombre;
        fila.insertCell().textContent = `${(p.participacion * 100).toFixed(2)}%`;
        
        const cuotaCell = fila.insertCell();
        cuotaCell.textContent = `${Math.abs(cuota).toFixed(2)} €`; 
        
        let textoAccion = '';
        if (saldoTotal < 0) {
            cuotaCell.style.color = 'red';
            textoAccion = 'PAGAR (Déficit)';
        } else if (saldoTotal > 0) {
            cuotaCell.style.color = 'green';
            textoAccion = 'DEVOLVER/ABONAR (Superávit)';
        } else {
             cuotaCell.style.color = 'black';
             cuotaCell.textContent = '0.00 €';
             textoAccion = 'N/A';
        }

        cuotaCell.title = textoAccion;
    });
}


// --- LÓGICA DE COPIA DE SEGURIDAD Y CIERRE DE EJERCICIO (ADAPTADA) ---

/**
 * Exporta el objeto datosGlobales completo.
 */
function exportarCopiaSeguridad() {
    // Exportamos el objeto GLOBAL con todas las fincas
    const datosJSON = JSON.stringify(datosGlobales, null, 2); 
    const blob = new Blob([datosJSON], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const nombreArchivo = `backup_gesconwil_GLOBAL_${new Date().toISOString().slice(0, 10)}.json`; 
    a.download = nombreArchivo; 

    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url);
    alert(`Copia de seguridad GLOBAL "${nombreArchivo}" descargada.`);
}


/**
 * Importa y reemplaza el objeto datosGlobales.
 */
function cargarCopiaSeguridad() {
    const input = document.getElementById('archivoBackup');
    const archivo = input.files[0];

    if (!archivo) {
        alert("Por favor, selecciona un archivo JSON de copia de seguridad GLOBAL.");
        return;
    }

    if (!confirm("ADVERTENCIA: ¿Estás seguro de que quieres cargar esta copia GLOBAL? Esto reemplazará TODOS los datos (todas las comunidades) actuales en tu navegador.")) {
        return;
    }

    const reader = new FileReader();

    reader.onload = function(e) {
        try {
            const contenido = e.target.result;
            const nuevosDatos = JSON.parse(contenido);
            
            // Verificación mínima para asegurar que es un backup global
            if (!nuevosDatos.fincas || !Array.isArray(nuevosDatos.fincas)) {
                throw new Error("Estructura de archivo inválida. No parece ser un backup global de múltiples comunidades.");
            }

            datosGlobales = nuevosDatos;

            guardarDatosLocal();
            cargarDatosLocal(); 
            
            alert("Copia de seguridad GLOBAL cargada y datos actualizados.");

        } catch (error) {
            alert("Error al procesar el archivo. Asegúrate de que es un archivo JSON válido y GLOBAL.");
            console.error(error);
        }
    };

    reader.readAsText(archivo);
}

/**
 * Cierra el ejercicio contable de la comunidad activa.
 */
function cerrarEjercicioContable() {
    const finca = getFincaActiva();
    if (!finca) {
        alert("Por favor, selecciona una comunidad para cerrar su ejercicio.");
        return;
    }

    const saldoFinal = calcularSaldoActual();

    if (!confirm(`CONFIRMA: El saldo final de ${finca.nombre} es ${saldoFinal.toFixed(2)} €. ¿Estás ABSOLUTAMENTE seguro de que quieres CERRAR EL EJERCICIO y ELIMINAR TODOS los movimientos contables? El saldo inicial del nuevo ejercicio será ${saldoFinal.toFixed(2)} €.`)) {
        return;
    }

    // 1. Guardar el saldo actual como saldo inicial
    finca.saldoInicial = saldoFinal; 
    
    // 2. Vaciar movimientos y reiniciar ID
    finca.movimientos = [];
    finca.nextMovimientoId = 1; 

    guardarDatosLocal();
    actualizarContabilidad(); 
    
    alert(`¡Ejercicio Contable Cerrado para ${finca.nombre}! El nuevo Saldo Inicial es ${saldoFinal.toFixed(2)} €. Los datos de propietarios se han mantenido.`);
    mostrarSeccion('contabilidad');
}


// --- INICIALIZACIÓN ---
window.onload = cargarDatosLocal;
