/**
 * The hero picture: an AI-generated neon portrait, stored in frontend/public as WebP (640 px, about 65 KB).
 * Replace /hero-character.webp to change it.
 */
export default function Character() {
  return (
    <img
      className="character"
      src="/hero-character.webp"
      alt="Neon portrait of a woman in a glossy jacket with futuristic glasses, beside floating checklists and documents"
      width={640}
      height={640}
      decoding="async"
      loading="eager"
    />
  );
}
