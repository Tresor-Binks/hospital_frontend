import type { ButtonHTMLAttributes, ReactNode } from 'react'
import styles from './ui.module.css'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  icon?: ReactNode
  iconOnly?: boolean
}

export function Button({ variant = 'primary', icon, iconOnly, className, children, type = 'button', ...rest }: ButtonProps) {
  const classes = [styles.btn, styles[variant], iconOnly ? styles.iconOnly : '', className ?? ''].join(' ')
  return (
    <button type={type} className={classes} {...rest}>
      {icon}
      {children}
    </button>
  )
}
