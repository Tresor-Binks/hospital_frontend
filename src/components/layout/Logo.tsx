import { useState } from 'react'
import { HeartPulse } from 'lucide-react'
import styles from './logo.module.css'

/**
 * Logo de l'application : charge `public/logo.png`.
 * Il est placé sur une pastille claire pour rester lisible sur fond sombre ; si le fichier est absent, une icône prend le relais.
 */
export function Logo({ size = 40 }: { size?: number }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className={styles.tile} style={{ width: size, height: size }}>
      {failed
        ? <HeartPulse size={Math.round(size * 0.55)} className={styles.fallback} aria-hidden />
        : <img src={`${import.meta.env.BASE_URL}logo.png`} alt="HMS" className={styles.img} onError={() => setFailed(true)} draggable={false} />}
    </span>
  )
}
