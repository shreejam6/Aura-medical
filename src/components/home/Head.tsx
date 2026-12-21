import type { ReactNode } from 'react'
import { cx } from '../ui'

export const Head = ({ title, children, light, as: Tag = 'h2' }: { title: string; children?: ReactNode; light?: boolean; as?: 'h1' | 'h2' }) => (
  <div className="max-w-2xl">
    <Tag className="display text-[2.1rem] sm:text-5xl">{title}</Tag>
    {children && <p className={cx('mt-4 text-lg leading-relaxed', light ? 'text-white/75' : 'text-muted')}>{children}</p>}
  </div>
)
