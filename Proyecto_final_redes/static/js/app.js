// =====================================================
// ====================== DEBUG ========================
// =====================================================

console.log("APP JS INICIADO");

// =====================================================
// ============ VARIABLES GLOBALES 3D =================
// =====================================================

window.estadoCarro = "STOP";

window.rpmIzq = 0;
window.rpmDer = 0;

window.pwmIzq = 0;
window.pwmDer = 0;

window.distanciaSensor = 0;

window.obstaculoDetectado = 0;
window.emergenciaActiva = 0;

// =====================================================
// ==================== DOM READY ======================
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    // =================================================
    // ==================== GRAFICAS ===================
    // =================================================

    let rpmIzqDatos = [];
    let rpmDerDatos = [];

    let pwmIzqDatos = [];
    let pwmDerDatos = [];

    let distanciaDatos = [];

    // =================================================
    // =================== CONTEXTOS ===================
    // =================================================

    const ctxRPMIzq =
        document.getElementById("grafRPMIzq")
        ?.getContext("2d");

    const ctxRPMDer =
        document.getElementById("grafRPMDer")
        ?.getContext("2d");

    const ctxPWMIzq =
        document.getElementById("grafPWMIzq")
        ?.getContext("2d");

    const ctxPWMDer =
        document.getElementById("grafPWMDer")
        ?.getContext("2d");

    const ctxDist =
        document.getElementById("grafDistancia")
        ?.getContext("2d");

    // =================================================
    // ================= GRAFICA RPM IZQ ===============
    // =================================================

    const grafRPMIzq = new Chart(ctxRPMIzq, {

        type: "line",

        data: {
            labels: [],
            datasets: [{
                label: "RPM Izquierda",
                data: rpmIzqDatos,
                borderWidth: 2,
                tension: 0.3
            }]
        },

        options: {
            responsive: true,
            animation: false
        }
    });

    // =================================================
    // ================= GRAFICA RPM DER ===============
    // =================================================

    const grafRPMDer = new Chart(ctxRPMDer, {

        type: "line",

        data: {
            labels: [],
            datasets: [{
                label: "RPM Derecha",
                data: rpmDerDatos,
                borderWidth: 2,
                tension: 0.3
            }]
        },

        options: {
            responsive: true,
            animation: false
        }
    });

    // =================================================
    // ================= GRAFICA PWM IZQ ===============
    // =================================================

    const grafPWMIzq = new Chart(ctxPWMIzq, {

        type: "line",

        data: {
            labels: [],
            datasets: [{
                label: "PWM Izquierda",
                data: pwmIzqDatos,
                borderWidth: 2,
                tension: 0.3
            }]
        },

        options: {
            responsive: true,
            animation: false
        }
    });

    // =================================================
    // ================= GRAFICA PWM DER ===============
    // =================================================

    const grafPWMDer = new Chart(ctxPWMDer, {

        type: "line",

        data: {
            labels: [],
            datasets: [{
                label: "PWM Derecha",
                data: pwmDerDatos,
                borderWidth: 2,
                tension: 0.3
            }]
        },

        options: {
            responsive: true,
            animation: false
        }
    });

    // =================================================
    // ================ GRAFICA DISTANCIA ==============
    // =================================================

    const grafDistancia = new Chart(ctxDist, {

        type: "line",

        data: {
            labels: [],
            datasets: [{
                label: "Distancia cm",
                data: distanciaDatos,
                borderWidth: 2,
                tension: 0.3
            }]
        },

        options: {
            responsive: true,
            animation: false
        }
    });

    // =================================================
    // ================= APAGAR LEDS ===================
    // =================================================

    function apagar(lista){

        lista.forEach(id => {

            document.getElementById(id)
                ?.classList.remove("activo");
        });
    }

    // =================================================
    // =================== FETCH DATA ==================
    // =================================================

    async function actualizarSistema(){

        try{

            const response =
                await fetch("/api/system");

            const data =
                await response.json();

            console.log("DATA:", data);

            if(!data.ok) return;

            // =========================================
            // ================ VARIABLES ===============
            // =========================================

            let rpmIzq =
                Number(data.rpm_izq) || 0;

            let rpmDer =
                Number(data.rpm_der) || 0;

            let pwmIzq =
                Number(data.pwm_izq) || 0;

            let pwmDer =
                Number(data.pwm_der) || 0;

            let distancia =
                Number(data.distancia) || 0;

            let estado =
                data.estado || "STOP";

            let obstaculo =
                Number(data.obstaculo) || 0;

            let emergencia =
                Number(data.emergencia) || 0;

            // =========================================
            // ===== VARIABLES GLOBALES GEMELO =========
            // =========================================

            window.estadoCarro = estado;

            window.rpmIzq = rpmIzq;
            window.rpmDer = rpmDer;

            window.pwmIzq = pwmIzq;
            window.pwmDer = pwmDer;

            window.distanciaSensor = distancia;

            window.obstaculoDetectado = obstaculo;

            window.emergenciaActiva = emergencia;

            // =========================================
            // =============== ACTUALIZAR UI ===========
            // =========================================

            document.getElementById("rpm_izq")
                .innerText = rpmIzq.toFixed(1);

            document.getElementById("rpm_der")
                .innerText = rpmDer.toFixed(1);

            document.getElementById("pwm_izq")
                .innerText = pwmIzq;

            document.getElementById("pwm_der")
                .innerText = pwmDer;

            document.getElementById("distancia")
                .innerText = distancia.toFixed(1);

            document.getElementById("estado_general")
                .innerText = estado;

            document.getElementById("estado_texto")
                .innerText = estado;

            document.getElementById("obstaculo_estado")
                .innerText =
                    obstaculo ? "SI" : "NO";

            // =========================================
            // ================= LEDS ==================
            // =========================================

            apagar([
                "led_izq_verde",
                "led_izq_amarillo",
                "led_izq_rojo"
            ]);

            apagar([
                "led_der_verde",
                "led_der_amarillo",
                "led_der_rojo"
            ]);

            apagar([
                "led_sys_verde",
                "led_sys_amarillo",
                "led_sys_rojo"
            ]);

            // =========================================
            // ============== MOTOR IZQ ================
            // =========================================

            if(rpmIzq > 40){

                document.getElementById(
                    "led_izq_verde"
                )?.classList.add("activo");

            }else if(rpmIzq > 5){

                document.getElementById(
                    "led_izq_amarillo"
                )?.classList.add("activo");

            }else{

                document.getElementById(
                    "led_izq_rojo"
                )?.classList.add("activo");
            }

            // =========================================
            // ============== MOTOR DER ================
            // =========================================

            if(rpmDer > 40){

                document.getElementById(
                    "led_der_verde"
                )?.classList.add("activo");

            }else if(rpmDer > 5){

                document.getElementById(
                    "led_der_amarillo"
                )?.classList.add("activo");

            }else{

                document.getElementById(
                    "led_der_rojo"
                )?.classList.add("activo");
            }

            // =========================================
            // ============== LED SISTEMA ==============
            // =========================================

            if(emergencia){

                document.getElementById(
                    "led_sys_rojo"
                )?.classList.add("activo");

            }else if(obstaculo){

                document.getElementById(
                    "led_sys_amarillo"
                )?.classList.add("activo");

            }else{

                document.getElementById(
                    "led_sys_verde"
                )?.classList.add("activo");
            }

            // =========================================
            // ============== ESTADO BOX ===============
            // =========================================

            const estadoBox =
                document.getElementById(
                    "estado_box"
                );

            estadoBox.className =
                "estado-box";

            if(emergencia){

                estadoBox.style.background =
                    "#7f1d1d";

            }else if(obstaculo){

                estadoBox.style.background =
                    "#78350f";

            }else{

                estadoBox.style.background =
                    "#14532d";
            }

            // =========================================
            // ================ GRAFICAS ===============
            // =========================================

            rpmIzqDatos.push(rpmIzq);
            rpmDerDatos.push(rpmDer);

            pwmIzqDatos.push(pwmIzq);
            pwmDerDatos.push(pwmDer);

            distanciaDatos.push(distancia);

            // =========================================
            // =============== LIMITE DATOS ============
            // =========================================

            if(rpmIzqDatos.length > 25){

                rpmIzqDatos.shift();
                rpmDerDatos.shift();

                pwmIzqDatos.shift();
                pwmDerDatos.shift();

                distanciaDatos.shift();

                grafRPMIzq.data.labels.shift();
                grafRPMDer.data.labels.shift();

                grafPWMIzq.data.labels.shift();
                grafPWMDer.data.labels.shift();

                grafDistancia.data.labels.shift();
            }

            // =========================================
            // ============== NUEVAS LABELS ============
            // =========================================

            grafRPMIzq.data.labels.push("");
            grafRPMDer.data.labels.push("");

            grafPWMIzq.data.labels.push("");
            grafPWMDer.data.labels.push("");

            grafDistancia.data.labels.push("");

            // =========================================
            // ============ ACTUALIZAR CHARTS ==========
            // =========================================

            grafRPMIzq.update();
            grafRPMDer.update();

            grafPWMIzq.update();
            grafPWMDer.update();

            grafDistancia.update();

        }catch(err){

            console.error(
                "ERROR FETCH:",
                err
            );
        }
    }

    // =================================================
    // ==================== CONTROL ====================
    // =================================================

    window.enviar = async function(cmd){

        try{

            const response =
                await fetch("/api/control", {

                    method:"POST",

                    headers:{
                        "Content-Type":"application/json"
                    },

                    body:JSON.stringify({
                        cmd:cmd
                    })
                });

            const data =
                await response.json();

            console.log(
                "COMANDO ENVIADO:",
                cmd,
                data
            );

        }catch(err){

            console.error(
                "ERROR CONTROL:",
                err
            );
        }
    }

    // =================================================
    // ===================== LOOP ======================
    // =================================================

    actualizarSistema();

    setInterval(
        actualizarSistema,
        250
    );

});