import React from "react";
import { useAnimatedCounter } from "../../../hooks/useAnimatedCounter";
import { formatarNumero } from "../utils/formatters";

export interface AnimatedNumberProps {
  readonly value: number | null | undefined;
  readonly decimals?: number;
  readonly duration?: number;
  readonly prefix?: string;
  readonly suffix?: string;
  readonly fallback?: string;
  readonly formatFn?: (val: number, decimals?: number) => string;
}

/**
 * AnimatedNumber
 * Renderiza um número com animação fluida de odômetro/count-up.
 * Integra com formatadores pt-BR e suporte nativo a acessibilidade e testes.
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  decimals = 0,
  duration = 1200,
  prefix = "",
  suffix = "",
  fallback = "indisponível",
  formatFn,
}) => {
  const animatedValue = useAnimatedCounter(value, { decimals, duration });

  if (value === null || value === undefined || Number.isNaN(value)) {
    return <>{fallback}</>;
  }

  const numToFormat = animatedValue ?? value;
  const formatted = formatFn
    ? formatFn(numToFormat, decimals)
    : formatarNumero(numToFormat, decimals);

  return (
    <>
      {prefix}
      {formatted}
      {suffix}
    </>
  );
};

export default AnimatedNumber;
