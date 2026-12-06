/**
 * The hero picture: an AI-generated neon portrait, stored in frontend/public.
 * Replace /hero-character.png to change it.
 */
export default function Character() {
  return (
    <img
      className="character"
      src="/hero-character.png"
      alt="Neon portrait of a woman in a glossy jacket with futuristic glasses, beside floating checklists and documents"
      width={1024}
      height={1024}
      loading="eager"
    />
  );
}
