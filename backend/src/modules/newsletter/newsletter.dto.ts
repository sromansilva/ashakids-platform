import { z } from 'zod';

export const newsletterSubscriptionSchema = z.object({
  email: z.string().email('Correo electrónico no válido'),
  consent: z.literal(true, { message: 'Debes aceptar recibir el boletín.' }),
});

export type NewsletterSubscriptionDTO = z.infer<typeof newsletterSubscriptionSchema>;

