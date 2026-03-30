import { Component, signal, computed, effect } from '@angular/core';

// Definimos los tipos de modo para mayor seguridad tipográfica
type PomodoroMode = 'task' | 'shortBreak' | 'longBreak';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  // Configuración de tiempos (en minutos)
  config = {
    task: signal(25),
    shortBreak: signal(5),
    longBreak: signal(15),
  };

  // Estado actual
  mode = signal<PomodoroMode>('task');
  minutes = signal(25);
  seconds = signal(0);
  isRunning = signal(false);
  taskCounter = signal(0); // Para saber cuándo toca pausa larga (cada 4 tareas)

  private timerInterval: any;
  private alarm = new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.ogg');

  displayTime = computed(() => {
    const m = this.minutes().toString().padStart(2, '0');
    const s = this.seconds().toString().padStart(2, '0');
    return `${m}:${s}`;
  });

  // Texto descriptivo del modo actual
  modeLabel = computed(() => {
    if (this.mode() === 'task') return 'Enfocado';
    if (this.mode() === 'shortBreak') return 'Pausa Corta';
    return 'Pausa Larga';
  });

  setMode(newMode: PomodoroMode) {
    this.pauseTimer();
    this.mode.set(newMode);
    this.minutes.set(this.config[newMode]());
    this.seconds.set(0);
  }

  toggleTimer() {
    this.isRunning() ? this.pauseTimer() : this.startTimer();
  }

  startTimer() {
    this.isRunning.set(true);
    this.timerInterval = setInterval(() => {
      if (this.seconds() === 0) {
        if (this.minutes() === 0) {
          this.handleTimerFinished();
        } else {
          this.minutes.update((m) => m - 1);
          this.seconds.set(59);
        }
      } else {
        this.seconds.update((s) => s - 1);
      }
    }, 1000);
  }

  pauseTimer() {
    this.isRunning.set(false);
    clearInterval(this.timerInterval);
  }

  handleTimerFinished() {
    this.pauseTimer();
    this.playAlarm();

    if (this.mode() === 'task') {
      this.taskCounter.update((c) => c + 1);
      // Cada 4 pomodoros, pausa larga
      if (this.taskCounter() % 4 === 0) {
        this.setMode('longBreak');
      } else {
        this.setMode('shortBreak');
      }
    } else {
      this.setMode('task');
    }

    alert(`¡Sesión de ${this.modeLabel()} terminada!`);
  }

  playAlarm() {
    this.alarm.play().catch((e) => console.log('Interacción necesaria para audio', e));
  }

  resetTimer() {
    this.setMode(this.mode());
  }

  // Actualizar configuraciones desde los inputs
  updateConfig(type: PomodoroMode, event: Event) {
    const val = (event.target as HTMLInputElement).valueAsNumber;
    if (val > 0) {
      this.config[type].set(val);
      if (this.mode() === type && !this.isRunning()) {
        this.minutes.set(val);
      }
    }
  }
}
