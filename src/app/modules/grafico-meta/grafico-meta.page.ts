import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LoadingController } from '@ionic/angular';
import tinycolor from 'tinycolor2';
import { Bolsillo } from 'src/app/clases/Items/bolsillo';
import { BolsillosService } from 'src/app/servicios/bolsillos/bolsillos.service';
import { DepositosService } from 'src/app/servicios/depositos/depositos.service';
import { Depositos } from 'src/app/clases/Items/depositos';
import { AsistenteService } from 'src/app/servicios/asistente/asistente.service';

export interface PuntoMeta {
  x: number;
  y: number;
  label: string;
  valor: number;
  acumulado: number;
}

@Component({
  selector: 'app-grafico-meta',
  templateUrl: './grafico-meta.page.html',
  styleUrls: ['./grafico-meta.page.scss'],
})
export class GraficoMetaPage implements OnInit {
  public bolsillo = new Bolsillo();
  public cargando = true;
  public sinMeta = false;

  public llevado = 0;
  public meta = 0;
  public falta = 0;
  public porcentaje = 0;
  public porcentajeVisual = 0;
  public excedente = 0;
  public completada = false;

  public depositosRecientes: Depositos[] = [];
  public totalIngresos = 0;
  public totalEgresos = 0;
  public mensajeEstado = '';

  public analisisMeta = '';
  public analisisCargando = false;
  public analisisError = '';

  /** Vista SVG del gráfico por puntos */
  readonly chartW = 320;
  readonly chartH = 200;
  readonly padL = 42;
  readonly padR = 16;
  readonly padT = 18;
  readonly padB = 36;

  public puntos: PuntoMeta[] = [];
  public polylinePoints = '';
  /** Path para relleno bajo la línea (estilo B). */
  public areaPath = '';
  public metaY = 0;
  public gridYs: number[] = [];
  public yLabels: { y: number; text: string }[] = [];
  public xLabels: { x: number; text: string }[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private bolsilloService: BolsillosService,
    private depositoService: DepositosService,
    private loadingController: LoadingController,
    private asistente: AsistenteService,
  ) {}

  private loading: any = null;

  async ionViewWillLeave() {
    try {
      if (this.loading) {
        await this.loading.dismiss();
        this.loading = null;
      }
    } catch { /* ya cerrado */ }
    try {
      await this.loadingController.dismiss();
    } catch { /* no hay overlay */ }
    this.cargando = false;
  }

  async ngOnInit() {
    this.loading = await this.loadingController.create({
      message: 'Cargando...',
      spinner: 'crescent',
    });
    await this.loading.present();
    try {
      const id = this.route.snapshot.paramMap.get('id');
      if (!id) {
        this.sinMeta = true;
        return;
      }

      const data = await this.bolsilloService.GetItem(id);
      if (!data?.id) {
        this.sinMeta = true;
        return;
      }

      this.bolsillo.setValues(data);

      const metaOk =
        this.bolsillo.EstadoMeta === true &&
        this.bolsillo.valorMeta != null &&
        Number(this.bolsillo.valorMeta) > 0;
      if (!metaOk) {
        this.sinMeta = true;
        return;
      }

      await this.cargarDepositosYCalcular();
      if (!this.sinMeta) {
        void this.cargarAnalisisAsistente();
      }
    } finally {
      this.cargando = false;
      try {
        if (this.loading) {
          await this.loading.dismiss();
          this.loading = null;
        }
      } catch { /* ya cerrado */ }
    }
  }

  private async cargarAnalisisAsistente(): Promise<void> {
    // No debe afectar el gráfico de meta si el endpoint falla
    this.analisisCargando = true;
    this.analisisError = '';
    this.analisisMeta = '';
    try {
      const pregunta =
        'Analiza cómo va esta meta de ahorro/gasto. Usa el progreso (llevado vs meta), ' +
        'ingresos, egresos y últimos depósitos. Dame un comentario breve (3-5 frases) ' +
        'con diagnóstico y un consejo concreto.';

      const bolsilloCtx = {
        id: this.bolsillo.id,
        nombre: this.bolsillo.nombre,
        subtotal: this.bolsillo.subtotal,
        valor: this.bolsillo.valor,
        EstadoMeta: this.bolsillo.EstadoMeta,
        valorMeta: this.bolsillo.valorMeta,
        color: this.bolsillo.color,
        llevado: this.llevado,
        meta: this.meta,
        falta: this.falta,
        excedente: this.excedente,
        porcentaje: this.porcentaje,
        completada: this.completada,
        totalIngresos: this.totalIngresos,
        totalEgresos: this.totalEgresos,
        mensajeEstado: this.mensajeEstado,
      };

      this.analisisMeta = await this.asistente.analizar(pregunta, {
        item: { id: this.bolsillo.idItem },
        bolsillos: [bolsilloCtx],
        depositos: this.bolsillo.depositos || [],
      });
    } catch (e: any) {
      // Silenciar 404 del asistente: la meta sigue visible
      const msg = e?.message || '';
      if (/not found|404/i.test(msg)) {
        this.analisisError = '';
        this.analisisMeta = '';
      } else {
        this.analisisError = msg || 'No se pudo obtener el análisis.';
      }
    } finally {
      this.analisisCargando = false;
    }
  }

  irChatAsistente(): void {
    if (!this.bolsillo?.id) return;
    this.router.navigate(['/tabs/tab2/asistente/bolsillo', this.bolsillo.id]);
  }

  private async cargarDepositosYCalcular(): Promise<void> {
    const idItem = this.bolsillo.idItem;
    let depositos: Depositos[] = [];
    if (idItem) {
      try {
        const todos = await this.depositoService.alldepositos(idItem);
        depositos = (todos || []).filter((d: Depositos) => d.idBolsillo === this.bolsillo.id);
      } catch {
        depositos = [];
      }
    }

    const ordenados = [...depositos].sort((a, b) => {
      const da = a.creado ? new Date(a.creado).getTime() : 0;
      const db = b.creado ? new Date(b.creado).getTime() : 0;
      if (da !== db) return da - db;
      return (a.fecha || '').localeCompare(b.fecha || '');
    });

    this.bolsillo.depositos = ordenados;
    this.depositosRecientes = [...ordenados].reverse().slice(0, 6);

    this.totalIngresos = 0;
    this.totalEgresos = 0;
    for (const d of depositos) {
      const v = Number(d.valor ?? 0);
      if (Number.isNaN(v)) continue;
      if (v >= 0) this.totalIngresos += v;
      else this.totalEgresos += Math.abs(v);
    }

    const saldoInicial =
      this.bolsillo.Vinicial === true || (this.bolsillo.valor != null && Number(this.bolsillo.valor) !== 0)
        ? Number(this.bolsillo.valor ?? 0)
        : 0;
    const subtotalApi = Number(this.bolsillo.subtotal ?? 0);
    const sumaDepositos = depositos.reduce((acc, d) => acc + (Number(d.valor) || 0), 0);
    const parteDepositos = depositos.length > 0
      ? sumaDepositos
      : (Number.isNaN(subtotalApi) ? 0 : subtotalApi);

    this.llevado = Math.max(0, (Number.isNaN(saldoInicial) ? 0 : saldoInicial) + parteDepositos);
    this.meta = Number(this.bolsillo.valorMeta ?? 0);
    this.falta = Math.max(0, this.meta - this.llevado);
    this.excedente = Math.max(0, this.llevado - this.meta);
    this.completada = this.meta > 0 && this.llevado >= this.meta;
    this.porcentaje = this.meta > 0 ? Math.round((this.llevado / this.meta) * 1000) / 10 : 0;
    this.porcentajeVisual = Math.min(100, this.porcentaje);
    this.mensajeEstado = this.resolverMensaje();
    this.construirGraficoPuntos(ordenados, Number.isNaN(saldoInicial) ? 0 : saldoInicial);
  }

  private construirGraficoPuntos(depositos: Depositos[], saldoInicial: number): void {
    const series: { label: string; acumulado: number; valor: number }[] = [];
    let acumulado = Math.max(0, saldoInicial);

    series.push({
      label: saldoInicial > 0 ? 'Inicio' : '0',
      acumulado,
      valor: saldoInicial,
    });

    for (const d of depositos) {
      const v = Number(d.valor ?? 0);
      if (Number.isNaN(v)) continue;
      acumulado = Math.max(0, acumulado + v);
      series.push({
        label: d.fecha || '·',
        acumulado,
        valor: v,
      });
    }

    if (series.length === 1 && this.llevado > 0 && saldoInicial === 0) {
      series[0].acumulado = this.llevado;
    }

    const maxValor = Math.max(this.meta, ...series.map(s => s.acumulado), 1) * 1.08;
    const plotW = this.chartW - this.padL - this.padR;
    const plotH = this.chartH - this.padT - this.padB;
    const n = series.length;
    const stepX = n <= 1 ? plotW / 2 : plotW / (n - 1);

    const toY = (v: number) => this.padT + plotH - (v / maxValor) * plotH;

    this.puntos = series.map((s, i) => {
      const x = n <= 1 ? this.padL + plotW / 2 : this.padL + i * stepX;
      return {
        x,
        y: toY(s.acumulado),
        label: s.label,
        valor: s.valor,
        acumulado: s.acumulado,
      };
    });

    this.polylinePoints = this.puntos.map(p => `${p.x},${p.y}`).join(' ');
    if (this.puntos.length > 0) {
      const baseY = this.padT + plotH;
      const first = this.puntos[0];
      const last = this.puntos[this.puntos.length - 1];
      const line = this.puntos.map(p => `L ${p.x} ${p.y}`).join(' ');
      this.areaPath = `M ${first.x} ${baseY} ${line} L ${last.x} ${baseY} Z`;
    } else {
      this.areaPath = '';
    }
    this.metaY = toY(this.meta);

    this.gridYs = [0.25, 0.5, 0.75, 1].map(f => this.padT + plotH * (1 - f));
    this.yLabels = [0, 0.5, 1].map(f => ({
      y: this.padT + plotH * (1 - f),
      text: this.formatCompact(maxValor * f),
    }));

    this.xLabels = [];
    if (this.puntos.length <= 5) {
      this.xLabels = this.puntos.map(p => ({ x: p.x, text: this.cortoLabel(p.label) }));
    } else {
      const idxs = [0, Math.floor((this.puntos.length - 1) / 2), this.puntos.length - 1];
      this.xLabels = idxs.map(i => ({
        x: this.puntos[i].x,
        text: this.cortoLabel(this.puntos[i].label),
      }));
    }
  }

  private cortoLabel(label: string): string {
    if (!label || label === '·') return '·';
    if (label === 'Inicio' || label === '0') return label;
    const parts = label.split('/');
    if (parts.length >= 2) return `${parts[0]}/${parts[1]}`;
    return label.length > 6 ? label.slice(0, 6) : label;
  }

  private formatCompact(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}k`;
    return `${Math.round(n)}`;
  }

  private resolverMensaje(): string {
    if (this.completada) {
      return this.excedente > 0
        ? '¡Meta superada! Excelente trabajo.'
        : '¡Meta alcanzada! Felicitaciones.';
    }
    if (this.porcentaje >= 75) return 'Estás muy cerca. Un último empujón.';
    if (this.porcentaje >= 40) return 'Buen ritmo. Sigue sumando a tu meta.';
    if (this.porcentaje > 0) return 'Buen inicio. La constancia marca la diferencia.';
    return 'Define movimientos en este bolsillo para avanzar hacia tu meta.';
  }

  formatNumberMil(value: number | string | undefined | null): string {
    if (value == null || value === '') return '0';
    const n = typeof value === 'number' ? value : Number(value);
    if (Number.isNaN(n)) return '0';
    return n.toLocaleString();
  }

  absValor(value: number | string | undefined | null): number {
    const n = typeof value === 'number' ? value : Number(value ?? 0);
    return Number.isNaN(n) ? 0 : Math.abs(n);
  }

  colorAcento(): string {
    return this.bolsillo.color || '#027abb';
  }

  /** Texto legible sobre el color del bolsillo (claro → oscuro, oscuro → blanco). */
  colorTextoSobreAcento(): string {
    return tinycolor(this.colorAcento()).isLight() ? '#111827' : '#ffffff';
  }

  Regresar(): void {
    if (this.bolsillo.idItem) {
      this.router.navigate(['tabs/tab2/tarjeta', this.bolsillo.idItem]);
      return;
    }
    this.router.navigate(['tabs/tab2']);
  }
}
