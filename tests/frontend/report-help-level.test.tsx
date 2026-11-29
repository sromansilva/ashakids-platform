import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ReportHelpLevel } from '@/shared/presentation/components/common/ReportHelpLevel';

function renderLevel(value: string | number | null, onChange = vi.fn()) {
  return {
    onChange,
    ...render(
      <div data-role="terapeuta">
        <ReportHelpLevel id="saved-help-level" value={value} disabled={false} onChange={onChange} />
      </div>,
    ),
  };
}

describe('ReportHelpLevel', () => {
  it('marks the saved numeric value as selected and fills its stars', () => {
    const { onChange } = renderLevel('1');

    const savedLevel = screen.getByRole('radio', { name: 'Ayuda total' });
    expect(savedLevel).toBeChecked();
    expect(screen.getAllByTestId('report-help-level-star').map((star) => star.getAttribute('data-filled')))
      .toEqual(['true', 'false', 'false', 'false', 'false']);
    expect(screen.getByText(/Nivel guardado: 1/)).toBeInTheDocument();

    fireEvent.click(savedLevel);
    expect(onChange).toHaveBeenCalledWith('Ayuda total');
  });

  it('accepts a numeric API value and preserves the existing label value when selecting a level', () => {
    const onChange = vi.fn();
    renderLevel(3, onChange);

    expect(screen.getByRole('radio', { name: 'Ayuda moderada' })).toBeChecked();
    expect(screen.getAllByTestId('report-help-level-star').map((star) => star.getAttribute('data-filled')))
      .toEqual(['true', 'true', 'true', 'false', 'false']);

    fireEvent.click(screen.getByRole('radio', { name: 'Sin ayuda' }));
    expect(onChange).toHaveBeenCalledWith('Sin ayuda');
  });

  it('maps a saved label to the same visual scale', () => {
    renderLevel('Ayuda alta');

    expect(screen.getByRole('radio', { name: 'Ayuda alta' })).toBeChecked();
    expect(screen.getAllByTestId('report-help-level-star').map((star) => star.getAttribute('data-filled')))
      .toEqual(['true', 'true', 'false', 'false', 'false']);
  });
});
