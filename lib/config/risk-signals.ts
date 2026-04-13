import type { RiskSeverity, RiskSignalKind } from "@/types/news";

export const SIGNAL_COPY: Record<
  RiskSignalKind,
  { label: string; severity: RiskSeverity; description: string }
> = {
  titular_sensacionalista: {
    label: "Titular sensacionalista",
    severity: "medium",
    description: "El titular usa lenguaje alarmista o absoluto y conviene leer la nota con cautela."
  },
  falta_contexto_temporal: {
    label: "Falta contexto temporal",
    severity: "medium",
    description: "La cobertura menciona hechos sensibles sin una referencia temporal suficientemente clara."
  },
  falta_contexto_procesal: {
    label: "Falta contexto procesal",
    severity: "high",
    description: "Se habla de denuncias o investigaciones sin estado procesal visible."
  },
  afirmacion_sin_atribucion_clara: {
    label: "Afirmación sin atribución clara",
    severity: "medium",
    description: "La pieza presenta afirmaciones fuertes sin fuente identificable en el texto analizado."
  },
  mezcla_opinion_hecho: {
    label: "Posible mezcla de opinión y hecho",
    severity: "medium",
    description: "La pieza parece mezclar framing editorial con información factual."
  },
  recirculacion_antigua: {
    label: "Recirculación antigua",
    severity: "low",
    description: "El artículo refiere hechos antiguos o se republica fuera de contexto temporal."
  },
  cobertura_unilateral: {
    label: "Cobertura unilateral",
    severity: "medium",
    description: "El tema aparece con baja diversidad de medios o de enfoques."
  },
  desbalance_de_fuentes: {
    label: "Desbalance de fuentes",
    severity: "high",
    description: "La narrativa se repite sin descargo, respuesta o soporte documental visible."
  },
  variacion_extrema_de_framing: {
    label: "Framing muy dispar",
    severity: "medium",
    description: "Un mismo tema se presenta con titulares muy diferentes entre medios."
  },
  amplificacion_subita: {
    label: "Amplificación súbita",
    severity: "medium",
    description: "Muchos medios publicaron en una ventana corta con títulos muy parecidos."
  },
  propuesta_sin_respaldo_documental: {
    label: "Propuesta sin respaldo documental",
    severity: "high",
    description: "No se encontró respaldo documental equivalente para la propuesta atribuida."
  },
  antecedente_sin_estado_verificable: {
    label: "Antecedente sin estado verificable",
    severity: "high",
    description: "La cobertura alude a un antecedente sin que se haya hallado un estado verificable."
  },
  claim_no_verificado: {
    label: "Claim no verificado",
    severity: "high",
    description: "La afirmación aparece en cobertura real, pero todavía no se halló apoyo documental suficiente."
  }
};
