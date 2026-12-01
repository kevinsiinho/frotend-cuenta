import { Component, Input, SimpleChanges } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { debounceTime, Subject } from 'rxjs';
import { Items } from 'src/app/clases/Items/items';
import { ItemsNotas } from 'src/app/clases/notas/items';
import { Notas } from 'src/app/clases/notas/notas';
import { NotasService } from 'src/app/servicios/notas/notas.service';
import { UserService } from 'src/app/servicios/user/user.service';
import tinycolor from 'tinycolor2';

@Component({
  selector: 'app-reciente',
  templateUrl: './reciente.component.html',
  styleUrls: ['./reciente.component.scss'],
})
export class RecienteComponent {
  @Input() items: Items[] = [];
  @Input() itemsC: Items[] = [];
  @Input() notas: Notas[] = [];

  itemsRecientes: Items[] = [];
  notasRecientes: Notas[] = [];
  compartidasRecientes: Items[] = [];

  isModalOpen = false;
  isModalOpen2 = false;
  public UpdateList = new Notas();
  public UpdateNote = new Notas();
  private cambiosTextoMap = new Map<string, Subject<any>>();
  private timeoutGuardar: any;
  public Acitem = new ItemsNotas();
  public Notasitems = new ItemsNotas();
  public notaitem = new ItemsNotas();
  public nota = new Notas();

  constructor(
    public userService: UserService,
    public link: Router,
    public notaServices: NotasService,
    public alertController: AlertController
  ) {}

  setOpen(isOpen: boolean, tipo: string) {
    this.isModalOpen = isOpen;
  }

  setOpen2(isOpen2: boolean) {
    this.isModalOpen2 = isOpen2;
  }

  async presentAlert(msn: String) {
    const alert = await this.alertController.create({
      header: 'Mensaje',
      message: '' + msn,
      buttons: ['OK'],
    });
    await alert.present();
  }

  ngOnChanges(_changes: SimpleChanges) {
    this.itemsRecientes = [...(this.items || [])]
      .sort((a, b) => new Date(b.reciente || 0).getTime() - new Date(a.reciente || 0).getTime())
      .slice(0, 6);

    this.notasRecientes = [...(this.notas || [])]
      .sort((a, b) => new Date(b.reciente || 0).getTime() - new Date(a.reciente || 0).getTime())
      .slice(0, 5);

    this.compartidasRecientes = [...(this.itemsC || [])]
      .sort((a, b) => new Date(b.reciente || 0).getTime() - new Date(a.reciente || 0).getTime())
      .slice(0, 4);
  }

  getCssVariables(color: string) {
    const lighterColor = tinycolor(color).lighten(30).toString();
    return {
      '--color1': color,
      '--color2': lighterColor,
    };
  }

  iconBg(color?: string): string {
    if (!color) return 'var(--ion-color-primary)';
    return color; // color real de la tarjeta (sin transparencia)
  }

  formatNumberMil(value: number | undefined | null): string {
    if (typeof value !== 'number') return '0';
    return value.toLocaleString();
  }

  tiempoRelativo(fecha?: Date | string | null): string {
    if (!fecha) return 'Sin fecha';
    const d = new Date(fecha);
    if (isNaN(d.getTime())) return 'Sin fecha';

    const diffMs = Date.now() - d.getTime();
    const min = Math.floor(diffMs / 60000);
    if (min < 1) return 'Ahora';
    if (min < 60) return `Hace ${min} min`;
    const hrs = Math.floor(min / 60);
    if (hrs < 24) return `Hace ${hrs} h`;
    const days = Math.floor(hrs / 24);
    if (days === 1) return 'Ayer';
    if (days < 7) return `Hace ${days} días`;
    return d.toLocaleDateString();
  }

  Ruta(id: string) {
    this.link.navigate(['/tabs/tab2/tarjeta/', id]);
  }

  guardarNota() {
    clearTimeout(this.timeoutGuardar);
    this.timeoutGuardar = setTimeout(() => {
      if (this.nota.texto!.length > 0) {
        this.UpdateNote.reciente = new Date();
        this.notaServices.Update(this.UpdateNote).then((res) => {
          if (res !== 204) {
            console.log('Error en el servidor');
          }
        });
      }
    }, 1000);
  }

  VerNota(isOpen2: boolean, nota: Notas) {
    this.isModalOpen2 = isOpen2;
    this.UpdateNote = nota;
    clearTimeout(this.timeoutGuardar);

    this.timeoutGuardar = setTimeout(() => {
      this.UpdateNote.reciente = new Date();
      if (
        this.UpdateNote.titulo == '' ||
        this.UpdateNote.titulo == null ||
        this.UpdateNote.titulo == undefined
      ) {
        this.UpdateNote.titulo = 'Sin título';
      }

      this.notaServices.Update(this.UpdateNote).then((res) => {
        if (res !== 204) {
          console.log('Error en el servidor');
        }
      });
    }, 1000);
  }

  Verlista(isOpen: boolean, nota: Notas) {
    this.isModalOpen = isOpen;
    this.UpdateList = nota;
  }

  ActualizarItem() {
    this.UpdateList.reciente = new Date();
    if (this.UpdateList.tipo == 'lista') {
      this.Acitem.estado = false;
      if (this.UpdateList.titulo == '' || this.UpdateList.titulo == null) {
        this.presentAlert('El título es obligatorio.');
      } else {
        if (this.Acitem.texto == '' || this.Acitem.texto == undefined) {
        } else {
          this.UpdateList.items!.push(this.Acitem);
          this.notaServices.Update(this.UpdateList).then((res) => {
            if (res === 204) {
              this.Acitem = new ItemsNotas();
            }
          });
        }
      }
    }
  }

  actualizarItemConRetraso(item: any) {
    if (!this.cambiosTextoMap.has(item.id)) {
      this.cambiosTextoMap.set(item.id, new Subject<any>());
      this.cambiosTextoMap
        .get(item.id)!
        .pipe(debounceTime(1000))
        .subscribe(() => {
          this.notaServices.Update(this.UpdateList).then((res) => {
            if (res !== 204) {
            }
          });
        });
    }
    this.cambiosTextoMap.get(item.id)!.next(item);
  }

  Eliminar(id: string) {
    this.notaServices.Delete(id).then((res) => {
      if (res == 204) {
        this.notas = this.notas.filter((nota) => nota.id !== id);
        this.notasRecientes = this.notasRecientes.filter((nota) => nota.id !== id);
      }
    });
  }

  EliminarItem(index: number) {
    this.UpdateList.items!.splice(index, 1);
    this.cambiosTextoMap.delete(index.toString());
    this.notaServices.Update(this.UpdateList).then((res) => {
      if (res !== 204) {
      }
    });
  }

  CambioEstado(index: number, estado: boolean) {
    this.UpdateList.items!.forEach((item: ItemsNotas, i) => {
      if (i === index) {
        this.UpdateList.items![i].estado = estado;
        this.notaServices.Update(this.UpdateList);
      }
    });
  }

  LinkCompartir(id: string) {
    this.link.navigate(['compartir/', id]);
  }
}
