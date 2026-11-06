import { useState } from "react";

/**
 * Poster <img> that picks the right size (AniList "large" ≈ 230px on phones, "extraLarge" on wide screens)
 * and fades in over its dominant colour once decoded, so grids never flash white.
 */
export default function PosterImage({
  small,
  large,
  sizes = "(max-width: 640px) 42vw, (max-width: 1024px) 25vw, 200px",
  alt = "",
  className = "",
  eager = false,
}: {
  small: string;
  large: string;
  sizes?: string;
  alt?: string;
  className?: string;
  eager?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const srcSet = small && large && small !== large ? `${small} 230w, ${large} 460w` : undefined;
  return (
    <img
      src={large || small}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onLoad={() => setLoaded(true)}
      className={`transition-[opacity,transform] duration-700 ease-out ${loaded ? "opacity-100" : "opacity-0"} ${className}`}
    />
  );
}
