import {fireEvent,render,screen} from '@testing-library/react';
import {expect,it,vi} from 'vitest';
import {WordWorld} from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordWorld';
it('abre el tutorial desde la isla y continúa al juego de tesoros',()=>{render(<WordWorld birthDate="2020-01-01" patientId={1} back={vi.fn()} legacy={vi.fn()}/>);fireEvent.click(screen.getByRole('button',{name:'Jugar El tesoro de palabras'}));expect(screen.getByRole('region',{name:'Tutorial: El tesoro de palabras'})).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'¡Vamos a jugar!'}));expect(screen.getByRole('progressbar',{name:'Tesoros en el cofre'})).toBeInTheDocument();});
