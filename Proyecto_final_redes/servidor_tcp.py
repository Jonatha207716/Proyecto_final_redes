#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import socket
import serial
import json
import time

# =====================================================
# ================= CONFIGURACION =====================
# =====================================================

SERIAL_PORT = "/dev/ttyACM0"
BAUDRATE = 115200

HOST = "0.0.0.0"
PORT = 5001

# =====================================================
# =================== SERIAL ==========================
# =====================================================

try:

    ser = serial.Serial(
        SERIAL_PORT,
        BAUDRATE,
        timeout=1
    )

    time.sleep(2)

    ser.reset_input_buffer()

    print(
        f"Arduino conectado en "
        f"{SERIAL_PORT}"
    )

except Exception as e:

    print("ERROR SERIAL:", e)

    exit()

# =====================================================
# ================= PARSE COMANDOS ====================
# =====================================================

def parse_cmd(cmd: str):

    cmd = cmd.strip().upper()

    # ================================================
    # =============== CONTROL VEHICULO ===============
    # ================================================

    if cmd in ("1", "2", "3", "4"):

        return ("CONTROL", cmd)

    # ================================================
    # ================== GET DATA ====================
    # ================================================

    if cmd == "GET":

        return ("GET", None)

    return (None, None)

# =====================================================
# ================= LEER JSON SERIAL ==================
# =====================================================

def leer_json():

    try:

        for _ in range(10):

            if ser.in_waiting > 0:

                line = ser.readline() \
                    .decode(
                        errors="ignore"
                    ) \
                    .strip()

                print("SERIAL:", line)

                # Validar JSON
                if (
                    line.startswith("{")
                    and
                    line.endswith("}")
                ):

                    try:

                        data = json.loads(line)

                        return data

                    except:

                        pass

        return None

    except Exception as e:

        print(
            "ERROR LECTURA:",
            e
        )

        return None

# =====================================================
# ==================== MAIN ===========================
# =====================================================

def main():

    print(
        f"Servidor TCP escuchando "
        f"en {HOST}:{PORT}"
    )

    with socket.socket(
        socket.AF_INET,
        socket.SOCK_STREAM
    ) as s:

        s.setsockopt(
            socket.SOL_SOCKET,
            socket.SO_REUSEADDR,
            1
        )

        s.bind((HOST, PORT))

        s.listen(5)

        while True:

            conn, addr = s.accept()

            with conn:

                print(
                    f"Cliente conectado:"
                    f" {addr}"
                )

                try:

                    data = conn.recv(1024)

                    if not data:
                        continue

                    raw = data.decode(
                        "utf-8",
                        errors="ignore"
                    ).strip()

                    print("TCP:", raw)

                    tipo, cmd = parse_cmd(raw)

                    # =================================
                    # ========== CONTROL ==============
                    # =================================

                    if tipo == "CONTROL":

                        ser.write(
                            cmd.encode()
                        )

                        ser.flush()

                        conn.sendall(
                            b"OK\n"
                        )

                    # =================================
                    # ============ GET ===============
                    # =================================

                    elif tipo == "GET":

                        datos = leer_json()

                        if datos:

                            response = json.dumps(
                                datos
                            )

                            conn.sendall(
                                (
                                    response + "\n"
                                ).encode()
                            )

                        else:

                            conn.sendall(
                                b"ERR:NO_DATA\n"
                            )

                    # =================================
                    # ========= CMD INVALIDO ==========
                    # =================================

                    else:

                        conn.sendall(
                            b"ERR:CMD\n"
                        )

                except Exception as e:

                    print(
                        "ERROR CLIENTE:",
                        e
                    )

# =====================================================
# ===================== START =========================
# =====================================================

if __name__ == "__main__":

    main()