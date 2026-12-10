import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EspacioImagenField } from './EspacioImagenField';
import { resolverImagenEspacioUrl } from '../utils/imagenEspacio';

describe('resolverImagenEspacioUrl', () => {
  it('devuelve null para valores vacíos', () => {
    expect(resolverImagenEspacioUrl(null)).toBeNull();
    expect(resolverImagenEspacioUrl('')).toBeNull();
    expect(resolverImagenEspacioUrl('   ')).toBeNull();
  });

  it('conserva rutas públicas del frontend y URLs absolutas', () => {
    expect(resolverImagenEspacioUrl('/espacios/quincho.jpeg')).toBe('/espacios/quincho.jpeg');
    expect(resolverImagenEspacioUrl('https://cdn.club.local/foto.jpg')).toBe(
      'https://cdn.club.local/foto.jpg',
    );
  });

  it('resuelve rutas /api/... contra el origen configurado del backend', () => {
    expect(resolverImagenEspacioUrl('/api/v1/espacios/4/imagen?f=abc.jpg')).toMatch(
      /\/api\/v1\/espacios\/4\/imagen\?f=abc\.jpg$/,
    );
  });
});

describe('EspacioImagenField', () => {
  it('muestra botón de subida cuando no hay imagen y dispara callback con archivo válido', () => {
    const onSeleccionarArchivo = vi.fn();
    render(<EspacioImagenField onSeleccionarArchivo={onSeleccionarArchivo} />);

    expect(screen.getByText('Subir imagen de portada')).toBeInTheDocument();

    const input = screen.getByLabelText('Seleccionar imagen de portada') as HTMLInputElement;
    const archivo = new File(['contenido'], 'cancha.jpg', { type: 'image/jpeg' });
    fireEvent.change(input, { target: { files: [archivo] } });

    expect(onSeleccionarArchivo).toHaveBeenCalledWith(archivo);
  });

  it('rechaza archivos con formato no permitido', () => {
    const onSeleccionarArchivo = vi.fn();
    render(<EspacioImagenField onSeleccionarArchivo={onSeleccionarArchivo} />);

    const input = screen.getByLabelText('Seleccionar imagen de portada') as HTMLInputElement;
    const archivo = new File(['pdf'], 'doc.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [archivo] } });

    expect(onSeleccionarArchivo).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Formato no permitido');
  });

  it('muestra la vista previa y permite quitar la imagen', () => {
    const onQuitarImagen = vi.fn();
    render(
      <EspacioImagenField
        imagenUrl="/espacios/pileta.jpeg"
        nombreEspacio="Pileta"
        onSeleccionarArchivo={vi.fn()}
        onQuitarImagen={onQuitarImagen}
      />,
    );

    const img = screen.getByAltText('Portada de Pileta');
    expect(img).toHaveAttribute('src', '/espacios/pileta.jpeg');

    fireEvent.click(screen.getByLabelText('Quitar imagen de portada'));
    expect(onQuitarImagen).toHaveBeenCalledTimes(1);
  });
});
