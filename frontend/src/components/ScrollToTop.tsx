import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * ScrollToTop
 * Reseta o scroll para o topo da página toda vez que a rota muda.
 * Também garante que animações baseadas em scroll (IntersectionObserver)
 * sejam re-disparadas corretamente ao entrar em uma nova página.
 */
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
