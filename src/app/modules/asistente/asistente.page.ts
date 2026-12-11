import { Component, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent, LoadingController } from '@ionic/angular';
import {
  AsistenteContexto,
  AsistenteService,
  AsistenteTipo,
} from 'src/app/servicios/asistente/asistente.service';

interface ChatMsg {
  role: 'user' | 'assistant' | 'system';
  text: string;
}

@Component({
  selector: 'app-asistente',
  templateUrl: './asistente.page.html',
  styleUrls: ['./asistente.page.scss'],
})
export class AsistentePage implements OnInit {
  @ViewChild(IonContent, { static: false }) content!: IonContent;

  public tipo: AsistenteTipo = 'tarjeta';
  public titulo = 'Asistente';
  public subtitulo = '';
  public cargandoContexto = true;
  public enviando = false;
  public pregunta = '';
  public mensajes: ChatMsg[] = [];
  public contexto: AsistenteContexto | null = null;
  public errorCarga = '';

  private idItem = '';
  private idBolsillo = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private asistente: AsistenteService,
    private loadingController: LoadingController,
  ) {}

  async ngOnInit() {
    this.tipo = (this.route.snapshot.paramMap.get('tipo') as AsistenteTipo) || 'tarjeta';
    this.idItem = this.route.snapshot.paramMap.get('id') || '';
    this.idBolsillo = this.route.snapshot.queryParamMap.get('bolsilloId') || '';

    if (this.tipo === 'bolsillo') {
      this.idBolsillo = this.idItem;
      this.titulo = 'Asistente del bolsillo';
    } else {
      this.titulo = 'Asistente de la tarjeta';
    }

    await this.cargarContexto();
  }

  Regresar() {
    if (this.tipo === 'bolsillo' && this.contexto?.item?.id) {
      this.router.navigate(['/tabs/tab2/tarjeta', this.contexto.item.id]);
      return;
    }
    if (this.idItem) {
      this.router.navigate(['/tabs/tab2/tarjeta', this.idItem]);
      return;
    }
    this.router.navigate(['/tabs/tab2']);
  }

  private async cargarContexto() {
    this.cargandoContexto = true;
    this.errorCarga = '';
    const loading = await this.loadingController.create({
      message: 'Cargando información...',
      spinner: 'crescent',
    });
    await loading.present();

    try {
      if (this.tipo === 'bolsillo') {
        this.contexto = await this.asistente.cargarContextoBolsillo(this.idBolsillo);
        this.subtitulo = this.contexto.bolsillo?.nombre || 'Bolsillo';
        this.idItem = this.contexto.item?.id || '';
      } else {
        this.contexto = await this.asistente.cargarContextoTarjeta(this.idItem);
        this.subtitulo = this.contexto.item?.itemname || 'Tarjeta';
      }

      this.mensajes = [
        {
          role: 'system',
          text: this.textoBienvenida(),
        },
      ];

      // Análisis automático inicial
      await this.preguntarInterno(this.preguntaInicial(), false);
    } catch (e: any) {
      this.errorCarga = e?.message || 'No se pudo cargar el contexto';
      this.mensajes = [
        {
          role: 'system',
          text: this.errorCarga,
        },
      ];
    } finally {
      this.cargandoContexto = false;
      try {
        await loading.dismiss();
      } catch { /* ya cerrado */ }
    }
  }

  private textoBienvenida(): string {
    if (this.tipo === 'bolsillo') {
      return `Ya cargué los datos de «${this.subtitulo}». Pregúntame cómo vas, cómo alcanzar tu meta o qué ajustar.`;
    }
    return `Ya cargué la tarjeta «${this.subtitulo}» con sus bolsillos y depósitos. Pregúntame cómo administras tu dinero o cómo mejorar.`;
  }

  private preguntaInicial(): string {
    if (this.tipo === 'bolsillo') {
      return 'Analiza este bolsillo: saldo, movimientos recientes y, si hay meta, cómo voy. Dame un resumen claro y 2-3 consejos prácticos.';
    }
    return 'Analiza esta tarjeta completa: totales, bolsillos, ingresos/egresos y patrones. Dame un resumen claro y 2-3 consejos prácticos para administrar mejor el dinero.';
  }

  async enviar() {
    const texto = this.pregunta.trim();
    if (!texto || this.enviando || !this.contexto) return;
    this.pregunta = '';
    await this.preguntarInterno(texto, true);
  }

  private async preguntarInterno(texto: string, mostrarUser: boolean) {
    if (!this.contexto) return;
    if (mostrarUser) {
      this.mensajes.push({ role: 'user', text: texto });
      this.scrollBottom();
    }

    this.enviando = true;
    try {
      const payload = this.payloadContexto();
      const respuesta = await this.asistente.analizar(texto, payload);
      this.mensajes.push({ role: 'assistant', text: respuesta });
    } catch (e: any) {
      this.mensajes.push({
        role: 'assistant',
        text: e?.message || 'No pude responder ahora. Intenta de nuevo.',
      });
    } finally {
      this.enviando = false;
      this.scrollBottom();
    }
  }

  /** Formato API: { pregunta, contexto: { item, bolsillos, depositos? } } */
  private payloadContexto(): Record<string, unknown> {
    if (!this.contexto) return {};
    const bolsillos =
      this.tipo === 'bolsillo' && this.contexto.bolsillo
        ? [this.contexto.bolsillo]
        : this.contexto.bolsillos || [];

    return {
      item: this.contexto.item || {},
      bolsillos,
      depositos: this.contexto.depositos || [],
    };
  }

  private scrollBottom() {
    setTimeout(() => {
      this.content?.scrollToBottom(250);
    }, 80);
  }

  sugerencias(): string[] {
    if (this.tipo === 'bolsillo') {
      return [
        '¿Cómo voy con mi meta?',
        '¿Qué puedo mejorar este mes?',
        'Resume mis últimos movimientos',
      ];
    }
    return [
      '¿En qué bolsillo gasto más?',
      '¿Cómo está mi balance general?',
      'Dame un plan para ahorrar más',
    ];
  }

  usarSugerencia(s: string) {
    this.pregunta = s;
    void this.enviar();
  }
}
