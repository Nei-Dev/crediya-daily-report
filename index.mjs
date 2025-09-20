import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Handlebars from 'handlebars';

const ses = new SESClient({ region: process.env.AWS_REGION });

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

// Pre-load and compile the Handlebars template
const templatePath = path.join(dirname, 'template', 'report.hbs');
const source = fs.readFileSync(templatePath, 'utf8');
const template = Handlebars.compile(source);

export const handler = async (event) => {

  const senderEmail = process.env.SENDER_EMAIL;
  const destinationEmail = process.env.DESTINATION_EMAIL;
  const subject = 'Reporte Diario de Créditos Aprobados';
  const charset = 'UTF-8';
  const currentyFormat = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  for (const record of event.Records) {
    const { totalApprovedCredits, totalAmountApproved } = JSON.parse(record.body);

    try {
      const messageBody = template({
        totalApprovedCredits,
        totalAmountApproved: currentyFormat.format(totalAmountApproved),
      });

      const command = new SendEmailCommand({
        Destination: {
          ToAddresses: [destinationEmail],
        },
        Message: {
          Body: {
            Html: {
              Charset: charset,
              Data: messageBody,
            },
          },
          Subject: {
            Charset: charset,
            Data: subject,
          },
        },
        Source: senderEmail,
      });

      await ses.send(command);
      console.log('Email sent successfully');
      
    } catch (error) {
      console.error('Error sending email:', error);
    }
  }

  return { statusCode: 200 };

}