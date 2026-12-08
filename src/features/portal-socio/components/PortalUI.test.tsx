import { useState } from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CheckCircle2 } from 'lucide-react';
import {
  PortalButton,
  PortalEmptyState,
  PortalFieldInput,
  PortalFieldSelect,
  PortalSegmentedSwitch,
  PortalSurface,
  PortalTag,
  PortalTitleBar,
} from './PortalUI';

describe('PortalUI', () => {
  it('PortalTitleBar no muestra barra vertical ni border-b debajo del título', () => {
    const { container } = render(
      <PortalTitleBar title="Cuota social" summary="Estado de períodos" />,
    );

    const header = container.querySelector('header');
    expect(header).toBeInTheDocument();
    expect(header).not.toHaveClass('border-b');
    expect(header?.querySelector('span[aria-hidden="true"]')).not.toBeInTheDocument();
  });

  it('PortalSurface usa superficies neutras sin degradado rojo en variant pass', () => {
    const { container } = render(
      <PortalSurface variant="pass" data-testid="surf">
        Contenido
      </PortalSurface>,
    );

    const surf = screen.getByTestId('surf');
    expect(surf).toHaveClass('bg-[var(--portal-surface-1)]');
    expect(surf.className).not.toContain('portal-surface-pass');
    expect(container.firstChild).toHaveClass('border-[var(--portal-border-subtle)]');
  });

  it('PortalButton primary no usa glow rojo y secondary usa tokens de texto cálidos', () => {
    render(
      <>
        <PortalButton variant="primary">Pagar</PortalButton>
        <PortalButton variant="secondary">Cancelar</PortalButton>
      </>,
    );

    const primary = screen.getByRole('button', { name: 'Pagar' });
    const secondary = screen.getByRole('button', { name: 'Cancelar' });
    expect(primary.className).not.toContain('shadow-[');
    expect(secondary).toHaveClass('text-[var(--portal-text-primary)]');
    expect(secondary.className).not.toContain('text-slate-');
  });

  it('PortalSegmentedSwitch renderiza tabs subrayadas, contador simple y soporta teclado', async () => {
    const user = userEvent.setup();

    function TabsWrapper() {
      const [val, setVal] = useState<'a' | 'b'>('a');
      return (
        <PortalSegmentedSwitch
          ariaLabel="Secciones"
          value={val}
          onChange={setVal}
          tabs={[
            { value: 'a', label: 'Pendientes', count: 2 },
            { value: 'b', label: 'Historial', count: 5 },
          ]}
        />
      );
    }

    render(<TabsWrapper />);

    const tablist = screen.getByRole('tablist', { name: 'Secciones' });
    expect(tablist).not.toHaveClass('bg-[#0d0506]');
    expect(tablist).toHaveClass('border-b');

    const tabA = screen.getByRole('tab', { name: /Pendientes/i });
    const tabB = screen.getByRole('tab', { name: /Historial/i });
    expect(tabA).toHaveAttribute('aria-selected', 'true');
    expect(tabA).toHaveClass('border-[var(--portal-text-primary)]');
    expect(tabA.className).not.toContain('bg-[#8A0002]');

    const countEl = screen.getByText('2');
    expect(countEl).toHaveClass('text-[var(--portal-text-muted)]');
    expect(countEl.className).not.toContain('bg-');

    tabA.focus();
    await user.keyboard('{ArrowRight}');
    expect(tabB).toHaveAttribute('aria-selected', 'true');
    expect(tabB).toHaveFocus();

    await user.keyboard('{Home}');
    expect(tabA).toHaveAttribute('aria-selected', 'true');
    expect(tabA).toHaveFocus();
  });

  it('PortalTag usa anillo sutil sin puntito decorativo y mantiene alto uniforme', () => {
    render(
      <>
        <PortalTag tone="active">Al día</PortalTag>
        <PortalTag tone="membership" dot>
          Membresía Activa
        </PortalTag>
      </>,
    );

    const active = screen.getByText('Al día');
    const membership = screen.getByText('Membresía Activa');
    expect(active).toHaveClass('h-5', 'ring-1');
    expect(membership).toHaveClass('h-5', 'ring-1');
    expect(active.querySelector('span')).toBeNull();
    expect(membership.querySelector('span')).toBeNull();
  });

  it('PortalEmptyState es compacto, sin caja en el ícono y con tokens de texto', () => {
    render(
      <PortalEmptyState
        testId="empty-icon"
        icon={<CheckCircle2 size={20} className="text-emerald-400" />}
        title="Sin pendientes"
        description="Todo al día"
      />,
    );

    const iconWrap = screen.getByTestId('empty-icon');
    expect(iconWrap.className).not.toContain('border');
    expect(iconWrap.className).not.toContain('bg-[');
    expect(iconWrap.closest('div.py-8')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sin pendientes' })).toHaveClass(
      'text-[var(--portal-text-primary)]',
    );
  });

  it('PortalFieldInput usa --portal-input-bg y sin slate', () => {
    render(<PortalFieldInput id="dni" label="DNI" />);
    const input = screen.getByLabelText('DNI');
    expect(input).toHaveClass('bg-[var(--portal-input-bg)]');
    expect(input.className).not.toContain('slate-');
  });

  it('PortalFieldSelect renderiza listbox oscuro propio sin select nativo ni azul de sistema', async () => {
    const user = userEvent.setup();

    function SelectWrapper() {
      const [val, setVal] = useState('');
      return (
        <PortalFieldSelect
          id="cat"
          label="Categoría *"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          options={[
            { value: '', label: 'Seleccioná una categoría…' },
            { value: '1', label: 'Única' },
            { value: '2', label: 'Mayores' },
          ]}
        />
      );
    }

    const { container } = render(<SelectWrapper />);
    expect(container.querySelector('select')).not.toBeInTheDocument();

    const trigger = screen.getByRole('combobox', { name: 'Categoría *' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const listbox = screen.getByRole('listbox');
    expect(listbox).toHaveClass('bg-[var(--portal-surface-1)]');
    expect(listbox.className).not.toContain('blue-');

    await user.click(screen.getByRole('option', { name: 'Única' }));
    expect(trigger).toHaveTextContent('Única');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    trigger.focus();
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(trigger).toHaveTextContent('Mayores');
  });

  it('PortalFieldInput type="date" abre calendario oscuro en español sin input[type=date] nativo ni azul de sistema', async () => {
    const user = userEvent.setup();

    function DateWrapper() {
      const [fecha, setFecha] = useState('2026-11-15');
      return (
        <PortalFieldInput
          id="desde"
          type="date"
          label="Desde fecha"
          min="2026-11-10"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
      );
    }

    const { container } = render(<DateWrapper />);
    expect(container.querySelector('input[type="date"]')).not.toBeInTheDocument();

    const input = screen.getByLabelText('Desde fecha');
    expect(input).toHaveValue('15/11/2026');

    await user.click(input);

    const dialog = screen.getByRole('dialog', { name: 'Calendario' });
    expect(dialog).toHaveClass('bg-[var(--portal-surface-1)]');
    expect(dialog).toHaveTextContent('Noviembre 2026');
    expect(dialog).toHaveTextContent('Lu');
    expect(dialog).toHaveTextContent('Limpiar');
    expect(dialog).toHaveTextContent('Hoy');

    // Días previos al mínimo (min="2026-11-10") quedan deshabilitados
    expect(screen.getByRole('button', { name: '5 de Noviembre de 2026' })).toBeDisabled();

    // Mantiene grilla fija de 6 semanas (42 días) para evitar saltos de altura entre meses
    expect(dialog.querySelectorAll('.grid-cols-7 > button')).toHaveLength(42);
    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }));
    expect(dialog).toHaveTextContent('Diciembre 2026');
    expect(dialog.querySelectorAll('.grid-cols-7 > button')).toHaveLength(42);
    await user.click(screen.getByRole('button', { name: 'Mes anterior' }));

    await user.click(screen.getByRole('button', { name: '20 de Noviembre de 2026' }));
    expect(input).toHaveValue('20/11/2026');
    expect(screen.queryByRole('dialog', { name: 'Calendario' })).not.toBeInTheDocument();

    await user.click(input);
    await user.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(input).toHaveValue('');
  });
});
