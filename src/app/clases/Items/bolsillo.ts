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
      if (!item) return

      // LoopBack/Mongo: a veces viene `id`, a veces `_id` (ObjectId)
      const rawId = item.id ?? item._id
      this.id = rawId != null ? String(rawId) : undefined

      this.posicion = Number(item.posicion) || 0
      this.nombre = item.nombre
      this.subtotal = Number(item.subtotal) || 0
      this.color = item.color
      this.Vinicial = item.Vinicial === true
      this.valor = item.valor != null ? Number(item.valor) : undefined
      this.creado = item.creado
      this.ultimaActividad = item.ultimaActividad || item.creado

      this.idItem = item.idItem != null ? String(item.idItem) : item.idItem
      this.idCreador = item.idCreador != null ? String(item.idCreador) : item.idCreador
      this.estado = item.estado === true
      this.ocultarBolsillo = item.ocultarBolsillo === true

      // Metas: conservar exactamente lo que hay en DB
      const metaFlag = item.EstadoMeta ?? item.estadoMeta
      this.EstadoMeta =
        metaFlag === true || metaFlag === 'true' || metaFlag === 1 || metaFlag === '1'

      if (item.valorMeta !== undefined && item.valorMeta !== null && item.valorMeta !== '') {
        const vm = Number(item.valorMeta)
        this.valorMeta = Number.isFinite(vm) ? vm : undefined
      } else {
        this.valorMeta = undefined
      }

      // Si en DB hay valorMeta > 0, la meta está activa aunque el flag venga mal
      if (this.valorMeta != null && this.valorMeta > 0) {
        this.EstadoMeta = true
      }

      this.depositos = item.depositos
    }
}
