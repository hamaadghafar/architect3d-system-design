import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from '../Link';
import { buttonClass, type ButtonSize, type ButtonVariant } from './styles';

type Common = { variant?: ButtonVariant; size?: ButtonSize; icon?: ReactNode; iconRight?: ReactNode; children?: ReactNode };

/** Standard button: one shape, six intents, three sizes. */
export function Button({ variant, size, icon, iconRight, children, className = '', type = 'button', ...rest }: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
      {iconRight}
    </button>
  );
}

/** A client-side link that looks like a button. */
export function ButtonLink({ to, variant, size, icon, iconRight, children, className = '', ...rest }: Common & { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <Link to={to} className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
      {iconRight}
    </Link>
  );
}
