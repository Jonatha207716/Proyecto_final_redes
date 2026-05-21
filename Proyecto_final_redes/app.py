#!/usr/bin/env python3
# -*- coding: utf-8 -*-

from flask import Flask, render_template, request, redirect, url_for, session, jsonify
from werkzeug.security import check_password_hash

import serial
import json
import time

# =====================================================
# ================= CREDENCIALES ======================
# =====================================================

APP_USER = "redes"

APP_PW_HASH = "scrypt:32768:8:1$mex9oXC3yGXur6bV$5d9c7b714dd9e5a01e37eace3a6114d5a14be633327bf0dea36923a37c4688005687c6498ae1d5988cefe552e6216ca6b21a74d9c9165dc10372c7908018f789"

SECRET_KEY = "root"

# =====================================================
# ==================== SERIAL =========================
# =====================================================

SERIAL_PORT = "/dev/ttyACM0"

BAUDRATE = 115200

arduino = None

# =====================================================
# ================= CONEXION SERIAL ===================
# =====================================================

def conectar_serial():

    global arduino

    try:

        arduino = serial.Serial(

            SERIAL_PORT,

            BAUDRATE,

            timeout=1
        )

        # Esperar reinicio Arduino
        time.sleep(2)

        arduino.reset_input_buffer()

        print(
            "Arduino conectado en",
            SERIAL_PORT
        )

    except Exception as e:

        arduino = None

        print(
            "ERROR SERIAL:",
            e
        )

# Conectar al iniciar
conectar_serial()

# =====================================================
# ====================== APP ==========================
# =====================================================

app = Flask(

    __name__,

    template_folder="templates",

    static_folder="static",

    static_url_path="/static"
)

app.secret_key = SECRET_KEY

# =====================================================
# ==================== VARIABLES ======================
# =====================================================

data = {

    # RPM
    "rpm_izq": 0,
    "rpm_der": 0,

    # PWM
    "pwm_izq": 0,
    "pwm_der": 0,

    # Sensor
    "distancia": 0,

    # Estado general
    "estado": "SIN DATOS",

    # Flags
    "obstaculo": 0,
    "emergencia": 0
}

# =====================================================
# ==================== FUNCIONES ======================
# =====================================================

def is_logged_in():

    return session.get("logged_in") is True

# =====================================================
# ================= LEER ARDUINO ======================
# =====================================================

def read_arduino():

    global data
    global arduino

    # =================================================
    # ============= RECONEXION SERIAL =================
    # =================================================

    if arduino is None or not arduino.is_open:

        conectar_serial()

        return

    # =================================================
    # ==================== LECTURA ====================
    # =================================================

    try:

        for _ in range(5):

            if arduino.in_waiting > 0:

                line = arduino.readline() \
                    .decode(errors='ignore') \
                    .strip()

                print("SERIAL:", line)

                # Evitar líneas vacías
                if not line:
                    return

                # =====================================
                # ============== JSON =================
                # =====================================

                if (
                    line.startswith("{")
                    and
                    line.endswith("}")
                ):

                    parsed = json.loads(line)

                    # RPM
                    data["rpm_izq"] = parsed.get(
                        "rpm_izq",
                        0
                    )

                    data["rpm_der"] = parsed.get(
                        "rpm_der",
                        0
                    )

                    # PWM
                    data["pwm_izq"] = parsed.get(
                        "pwm_izq",
                        0
                    )

                    data["pwm_der"] = parsed.get(
                        "pwm_der",
                        0
                    )

                    # Distancia
                    data["distancia"] = parsed.get(
                        "distancia",
                        0
                    )

                    # Estado
                    data["estado"] = parsed.get(
                        "estado",
                        "SIN DATOS"
                    )

                    # Flags
                    data["obstaculo"] = parsed.get(
                        "obstaculo",
                        0
                    )

                    data["emergencia"] = parsed.get(
                        "emergencia",
                        0
                    )

                    return

    except Exception as e:

        print(
            "ERROR LECTURA:",
            e
        )

        arduino = None

# =====================================================
# ====================== LOGIN ========================
# =====================================================

@app.route(
    "/login",
    methods=["GET", "POST"]
)
def login():

    if request.method == "POST":

        user = request.form.get(
            "username",
            ""
        ).strip()

        pw = request.form.get(
            "password",
            ""
        )

        # =============================================
        # ============ VALIDAR LOGIN ==================
        # =============================================

        if (
            user == APP_USER
            and
            check_password_hash(
                APP_PW_HASH,
                pw
            )
        ):

            session["logged_in"] = True

            return redirect(
                url_for("index")
            )

        return render_template(

            "login.html",

            error="Usuario o contraseña incorrectos"
        )

    return render_template(

        "login.html",

        error=None
    )

# =====================================================
# ===================== LOGOUT ========================
# =====================================================

@app.route("/logout")
def logout():

    session.clear()

    return redirect(
        url_for("login")
    )

# =====================================================
# ======================= WEB =========================
# =====================================================

@app.route("/")
def index():

    if not is_logged_in():

        return redirect(
            url_for("login")
        )

    return render_template(
        "index.html"
    )

# =====================================================
# =================== API SYSTEM ======================
# =====================================================

@app.get("/api/system")
def system_data():

    if not is_logged_in():

        return jsonify({
            "ok": False
        }), 401

    # Leer Arduino
    read_arduino()

    # Enviar JSON frontend
    return jsonify({

        "ok": True,

        # RPM
        "rpm_izq": data["rpm_izq"],
        "rpm_der": data["rpm_der"],

        # PWM
        "pwm_izq": data["pwm_izq"],
        "pwm_der": data["pwm_der"],

        # Distancia
        "distancia": data["distancia"],

        # Estado
        "estado": data["estado"],

        # Flags
        "obstaculo": data["obstaculo"],
        "emergencia": data["emergencia"]
    })

# =====================================================
# ================= CONTROL VEHICULO ==================
# =====================================================

@app.post("/api/control")
def control_motor():

    global arduino

    if not is_logged_in():

        return jsonify({
            "ok": False
        }), 401

    # =============================================
    # =============== COMANDO =====================
    # =============================================

    comando = request.json.get(
        "cmd",
        3
    )

    try:

        if arduino and arduino.is_open:

            # =====================================
            # ===== ENVIAR CON SALTO LINEA =======
            # =====================================

            arduino.write(

                (str(comando) + "\n")
                .encode()

            )

            arduino.flush()

            print(
                "COMANDO ENVIADO:",
                comando
            )

            return jsonify({
                "ok": True
            })

    except Exception as e:

        print(
            "ERROR ENVIO:",
            e
        )

        arduino = None

    return jsonify({
        "ok": False
    })

# =====================================================
# ======================= PING ========================
# =====================================================

@app.get("/api/ping")
def ping():

    if not is_logged_in():

        return jsonify({
            "ok": False
        }), 401

    return jsonify({
        "ok": True
    })

# =====================================================
# ======================= MAIN ========================
# =====================================================

if __name__ == "__main__":

    app.run(

        host="0.0.0.0",

        port=5000,

        debug=True,

        threaded=True
    )