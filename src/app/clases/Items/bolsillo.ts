import { Depositos } from "./depositos";

export class Bolsillo {
    id?:string
    posicion!:number
    nombre!:string;
    subtotal!:number;
    color!:string;
    Vinicial?:boolean=false
    valor?:number
    creado?:Date
    ultimaActividad?: Date | string
    idItem!:string
    idCreador!:string
    estado?: boolean
    ocultarBolsillo?: boolean
    /** Debe coincidir con el backend (`EstadoMeta`). */
    EstadoMeta?: boolean = false
    valorMeta?: number
    depositos?:Depositos[]
    setValues(item:any){
      this.id=item.id
      this.posicion=item.posicion
      this.nombre=item.nombre;
      this.subtotal=item.subtotal;
      this.color=item.color;
      this.Vinicial=item.Vinicial;
      this.valor=item.valor
      this.creado=item.creado
      // Si el API aún no trae ultimaActividad, usamos creado para no mostrar "Sin fecha"
      this.ultimaActividad=item.ultimaActividad || item.creado
      this.idItem=item.idItem
      this.idCreador=item.idCreador
      this.estado=item.estado
      this.ocultarBolsillo=item.ocultarBolsillo === true
      this.EstadoMeta = item.EstadoMeta === true || item.estadoMeta === true
      this.valorMeta=item.valorMeta
      this.depositos=item.depositos
    }
}
