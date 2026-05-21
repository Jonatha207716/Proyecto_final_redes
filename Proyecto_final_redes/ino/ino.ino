// =====================================================
// ============ VEHICULO WEB CONTROLADO V2 =============
// =====================================================

// =====================================================
// ===================== PINES =========================
// =====================================================

// ---------- MOTOR IZQUIERDO ----------
#define ENA 5
#define IN1 6
#define IN2 7

// ---------- MOTOR DERECHO ----------
#define ENB 9
#define IN3 10
#define IN4 11

// ---------- ENCODERS ----------
#define ENC_IZQ 2
#define ENC_DER 3

// ---------- ULTRASONICO ----------
#define TRIG 12
#define ECHO 13

// =====================================================
// ==================== CONFIG =========================
// =====================================================

float PULSOS_POR_VUELTA = 660.0;

// PWM base
int pwm_base_izq = 150;
int pwm_base_der = 80;

// PWM giro
int pwm_giro = 60;

// Distancia minima
float DISTANCIA_MIN = 15.0;

// =====================================================
// =================== VARIABLES =======================
// =====================================================

// ---------- ENCODERS ----------
volatile long pulsos_izq = 0;
volatile long pulsos_der = 0;

// ---------- RPM ----------
float rpm_izq = 0;
float rpm_der = 0;

// ---------- TIEMPO ----------
unsigned long t_prev = 0;
unsigned long t_ultra = 0;
unsigned long t_json = 0;

long prev_izq = 0;
long prev_der = 0;

// ---------- ULTRASONICO ----------
float distancia = 0;

// ---------- ESTADOS ----------
String estado = "STOP";

bool obstaculo = false;
bool emergencia = false;

// =====================================================
// =================== COMANDOS ========================
// =====================================================

// 1 = adelante
// 2 = derecha
// 3 = izquierda
// 4 = stop
// 5 = emergencia

int comando = 4;

// =====================================================
// ================= INTERRUPCIONES ====================
// =====================================================

void contarIzq() {

  pulsos_izq++;
}

void contarDer() {

  pulsos_der++;
}

// =====================================================
// ==================== SETUP ==========================
// =====================================================

void setup() {

  Serial.begin(115200);

  // ---------- MOTORES ----------
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);

  pinMode(ENB, OUTPUT);
  pinMode(IN3, OUTPUT);
  pinMode(IN4, OUTPUT);

  // ---------- ENCODERS ----------
  pinMode(ENC_IZQ, INPUT_PULLUP);
  pinMode(ENC_DER, INPUT_PULLUP);

  attachInterrupt(
    digitalPinToInterrupt(ENC_IZQ),
    contarIzq,
    RISING
  );

  attachInterrupt(
    digitalPinToInterrupt(ENC_DER),
    contarDer,
    RISING
  );

  // ---------- ULTRASONICO ----------
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);

  detener();

  Serial.println("Sistema iniciado");
}

// =====================================================
// ==================== MOTORES ========================
// =====================================================

void adelante() {

  // IZQUIERDO
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);

  // DERECHO
  digitalWrite(IN3, HIGH);
  digitalWrite(IN4, LOW);

  analogWrite(ENA, pwm_base_izq);
  analogWrite(ENB, pwm_base_der);

  estado = "ADELANTE";
}

// =====================================================

void derecha() {

  // IZQUIERDO RAPIDO
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);

  // DERECHO LENTO
  digitalWrite(IN3, HIGH);
  digitalWrite(IN4, LOW);

  analogWrite(ENA, pwm_base_izq);
  analogWrite(ENB, pwm_giro);

  estado = "DERECHA";
}

// =====================================================

void izquierda() {

  // IZQUIERDO LENTO
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);

  // DERECHO RAPIDO
  digitalWrite(IN3, HIGH);
  digitalWrite(IN4, LOW);

  analogWrite(ENA, pwm_giro);
  analogWrite(ENB, pwm_base_der);

  estado = "IZQUIERDA";
}

// =====================================================

void detener() {

  digitalWrite(IN1, LOW);
  digitalWrite(IN2, LOW);

  digitalWrite(IN3, LOW);
  digitalWrite(IN4, LOW);

  analogWrite(ENA, 0);
  analogWrite(ENB, 0);

  estado = "STOP";
}

// =====================================================

void paroEmergencia() {

  detener();

  emergencia = true;

  estado = "EMERGENCIA";
}

// =====================================================
// ================== ULTRASONICO ======================
// =====================================================

float medirDistancia() {

  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);

  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);

  digitalWrite(TRIG, LOW);

  long duracion =
    pulseIn(ECHO, HIGH, 25000);

  float dist =
    duracion * 0.034 / 2.0;

  return dist;
}

// =====================================================
// ==================== SERIAL =========================
// =====================================================

void leerSerial() {

  if (Serial.available()) {

    char c = Serial.read();

    // ---------- ADELANTE ----------
    if (c == '1') {

      if (!emergencia) {

        comando = 1;
      }
    }

    // ---------- DERECHA ----------
    else if (c == '2') {

      if (!emergencia) {

        comando = 2;
      }
    }

    // ---------- IZQUIERDA ----------
    else if (c == '3') {

      if (!emergencia) {

        comando = 3;
      }
    }

    // ---------- STOP ----------
    else if (c == '4') {

      comando = 4;

      emergencia = false;
    }

    // ---------- EMERGENCIA ----------
    else if (c == '5') {

      comando = 5;
    }
  }
}

// =====================================================
// ==================== LOOP ===========================
// =====================================================

void loop() {

  // =================================================
  // ================= LEER SERIAL ===================
  // =================================================

  leerSerial();

  // =================================================
  // =============== ULTRASONICO =====================
  // =================================================

  if (millis() - t_ultra >= 100) {

    distancia = medirDistancia();

    t_ultra = millis();
  }

  // =================================================
  // ============== DETECTAR OBSTACULO ===============
  // =================================================

  if (
    distancia <= DISTANCIA_MIN &&
    distancia > 0
  ) {

    obstaculo = true;

  } else {

    obstaculo = false;
  }

  // =================================================
  // ============== MAQUINA ESTADOS ==================
  // =================================================

  // ---------- EMERGENCIA ----------
  if (comando == 5) {

    paroEmergencia();
  }

  // ---------- STOP ----------
  else if (comando == 4) {

    detener();
  }

  // ---------- OBSTACULO ----------
  else if (
    obstaculo &&
    comando == 1
  ) {

    detener();

    estado = "OBSTACULO";
  }

  // ---------- ADELANTE ----------
  else if (comando == 1) {

    adelante();
  }

  // ---------- DERECHA ----------
  else if (comando == 2) {

    derecha();
  }

  // ---------- IZQUIERDA ----------
  else if (comando == 3) {

    izquierda();
  }

  // =================================================
  // ==================== RPM ========================
  // =================================================

  unsigned long ahora = millis();

  float dt =
    (ahora - t_prev) / 1000.0;

  if (dt >= 0.2) {

    long delta_izq =
      pulsos_izq - prev_izq;

    long delta_der =
      pulsos_der - prev_der;

    rpm_izq =
      (delta_izq / PULSOS_POR_VUELTA) *
      (60.0 / dt);

    rpm_der =
      (delta_der / PULSOS_POR_VUELTA) *
      (60.0 / dt);

    prev_izq = pulsos_izq;
    prev_der = pulsos_der;

    t_prev = ahora;
  }

  // =================================================
  // ==================== JSON =======================
  // =================================================

  if (millis() - t_json >= 250) {

    Serial.print("{");

    Serial.print("\"rpm_izq\":");
    Serial.print(rpm_izq);

    Serial.print(",\"rpm_der\":");
    Serial.print(rpm_der);

    Serial.print(",\"pwm_izq\":");

    if (
      estado == "IZQUIERDA"
    ) {

      Serial.print(pwm_giro);

    } else {

      Serial.print(pwm_base_izq);
    }

    Serial.print(",\"pwm_der\":");

    if (
      estado == "DERECHA"
    ) {

      Serial.print(pwm_giro);

    } else {

      Serial.print(pwm_base_der);
    }

    Serial.print(",\"distancia\":");
    Serial.print(distancia);

    Serial.print(",\"estado\":\"");
    Serial.print(estado);
    Serial.print("\"");

    Serial.print(",\"obstaculo\":");
    Serial.print(obstaculo);

    Serial.print(",\"emergencia\":");
    Serial.print(emergencia);

    Serial.println("}");

    t_json = millis();
  }
}