// =====================================================
// ===================== IMPORTS =======================
// =====================================================

import * as THREE from
'https://unpkg.com/three@0.158.0/build/three.module.js?module';

import { OrbitControls } from
'https://unpkg.com/three@0.158.0/examples/jsm/controls/OrbitControls.js?module';

import { GLTFLoader } from
'https://unpkg.com/three@0.158.0/examples/jsm/loaders/GLTFLoader.js?module';

// =====================================================
// ================= VARIABLES GLOBALES ================
// =====================================================

let carro = null;

// Movimiento
let velocidad = 0.025;

// Rotación
let velocidadGiro = 0.03;

// Dirección actual
let direccion = 0;

// =====================================================
// ======================= ESCENA ======================
// =====================================================

const scene = new THREE.Scene();

scene.background =
    new THREE.Color(0x111827);

// =====================================================
// ======================= CAMARA ======================
// =====================================================

const camera =
    new THREE.PerspectiveCamera(

        45,

        window.innerWidth / 500,

        0.1,

        1000
    );

camera.position.set(
    0,
    2,
    6
);

// =====================================================
// ======================= RENDER ======================
// =====================================================

const viewer =
    document.getElementById("viewer3d");

const renderer =
    new THREE.WebGLRenderer({

        antialias:true

    });

renderer.setSize(

    viewer.clientWidth,

    viewer.clientHeight
);

renderer.setPixelRatio(
    window.devicePixelRatio
);

renderer.shadowMap.enabled = true;

viewer.appendChild(
    renderer.domElement
);

// =====================================================
// ======================== LUCES ======================
// =====================================================

const ambientLight =
    new THREE.AmbientLight(
        0xffffff,
        2
    );

scene.add(ambientLight);

// =====================================================

const directionalLight =
    new THREE.DirectionalLight(
        0xffffff,
        2
    );

directionalLight.position.set(
    5,
    10,
    7
);

directionalLight.castShadow = true;

scene.add(directionalLight);

// =====================================================
// ======================= CONTROLES ===================
// =====================================================

const controls =
    new OrbitControls(
        camera,
        renderer.domElement
    );

controls.enableDamping = true;

// =====================================================
// ========================= GRID ======================
// =====================================================

const grid =
    new THREE.GridHelper(
        20,
        20
    );

scene.add(grid);

// =====================================================
// ========================= PISO ======================
// =====================================================

const floorGeometry =
    new THREE.PlaneGeometry(
        20,
        20
    );

const floorMaterial =
    new THREE.MeshStandardMaterial({

        color:0x1f2937

    });

const floor =
    new THREE.Mesh(
        floorGeometry,
        floorMaterial
    );

floor.rotation.x = -Math.PI / 2;

floor.position.y = -0.01;

floor.receiveShadow = true;

scene.add(floor);

// =====================================================
// ==================== CARGAR MODELO ==================
// =====================================================

const loader =
    new GLTFLoader();

loader.load(

    '/static/multimedia/Carro_Redes_P.glb',

    // =================================================
    // ==================== SUCCESS ====================
    // =================================================

    function(gltf){

        carro = gltf.scene;

        console.log(
            "MODELO CARGADO"
        );

        // =============================================
        // ================= ESCALA ====================
        // =============================================

        carro.scale.set(
            0.01,
            0.01,
            0.01
        );

        // =============================================
        // ================= ROTACION ==================
        // =============================================

        carro.rotation.x = 0;

        carro.rotation.y = Math.PI;

        carro.rotation.z = 0;

        // =============================================
        // ===== CENTRAR AUTOMATICAMENTE MODELO =======
        // =============================================

        const box =
            new THREE.Box3()
            .setFromObject(carro);

        const center =
            box.getCenter(
                new THREE.Vector3()
            );

        carro.position.sub(center);

        // =============================================
        // ===== SUBIR MODELO SOBRE EL PISO ===========
        // =============================================

        carro.position.y = 0.2;

        // =============================================
        // ===== REEMPLAZAR MATERIALES MALOS ==========
        // =============================================

        carro.traverse((node) => {

            if(node.isMesh){

                let colorFinal = 0xaaaaaa;

                if(
                    node.material &&
                    node.material.color
                ){

                    colorFinal =
                        node.material.color;
                }

                node.material =
                    new THREE.MeshStandardMaterial({

                        color: colorFinal,

                        metalness:0.2,

                        roughness:0.7
                    });

                node.castShadow = true;

                node.receiveShadow = true;
            }
        });

        // =============================================
        // ============== AGREGAR ESCENA ===============
        // =============================================

        scene.add(carro);
    },

    // =================================================
    // =================== PROGRESO ====================
    // =================================================

    function(xhr){

        console.log(

            (
                xhr.loaded /
                xhr.total * 100
            ).toFixed(2)

            + '% cargado'
        );
    },

    // =================================================
    // ===================== ERROR =====================
    // =================================================

    function(error){

        console.error(
            "ERROR GLB:",
            error
        );
    }
);

// =====================================================
// ======================= RESIZE ======================
// =====================================================

window.addEventListener(

    'resize',

    () => {

        camera.aspect =
            viewer.clientWidth /
            viewer.clientHeight;

        camera.updateProjectionMatrix();

        renderer.setSize(

            viewer.clientWidth,

            viewer.clientHeight
        );
    }
);

// =====================================================
// ================= MOVIMIENTO REAL ===================
// =====================================================

function moverAdelante(){

    if(!carro) return;

    // =====================================
    // ===== VECTOR FRONTAL REAL ===========
    // =====================================

    const direccion =
        new THREE.Vector3();

    carro.getWorldDirection(
        direccion
    );

    // =====================================
    // ===== MOVER SEGUN DIRECCION =========
    // =====================================

    carro.position.add(

        direccion.multiplyScalar(
            velocidad
        )
    );
}
// =====================================================

function girarDerecha(){

    if(!carro) return;

    carro.rotation.y -=
        velocidadGiro;

    direccion = -1;
}

// =====================================================

function girarIzquierda(){

    if(!carro) return;

    carro.rotation.y +=
        velocidadGiro;

    direccion = 1;
}

// =====================================================
// ======================= ANIMATE =====================
// =====================================================

function animate(){

    requestAnimationFrame(
        animate
    );

    controls.update();

    // =============================================
    // =========== GEMELO DIGITAL ==================
    // =============================================

    if(carro){

        const estado =
            window.estadoCarro || "STOP";

        // =========================================
        // ================ ADELANTE ===============
        // =========================================

        if(estado === "ADELANTE"){

            moverAdelante();
        }

        // =========================================
        // ================ DERECHA ================
        // =========================================

        else if(estado === "DERECHA"){

            girarDerecha();

            moverAdelante();
        }

        // =========================================
        // =============== IZQUIERDA ===============
        // =========================================

        else if(estado === "IZQUIERDA"){

            girarIzquierda();

            moverAdelante();
        }

        // =========================================
        // ================ OBSTACULO ==============
        // =========================================

        else if(estado === "OBSTACULO"){

            carro.rotation.z =
                Math.sin(
                    Date.now() * 0.01
                ) * 0.01;
        }

        // =========================================
        // ============== EMERGENCIA ===============
        // =========================================

        else if(estado === "EMERGENCIA"){

            carro.rotation.z =
                Math.sin(
                    Date.now() * 0.03
                ) * 0.04;
        }

        // =========================================
        // ================= STOP ==================
        // =========================================

        else if(estado === "STOP"){

            carro.rotation.z *= 0.9;
        }
    }

    // =============================================
    // ================= RENDER ====================
    // =============================================

    renderer.render(
        scene,
        camera
    );
}

// =====================================================
// ===================== INICIAR =======================
// =====================================================

animate();