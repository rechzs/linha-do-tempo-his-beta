import { S3Client, HeadBucketCommand, GetObjectCommand } from '@aws-sdk/client-s3';

const bucket = 'assets';
const mediaKey = /^[a-z0-9_-]+\.(avif|webp|png|jpe?g)$/;
const maximumBytes = 5 * 1024 * 1024;

export function openMediaStorage(env = process.env) {
  const { AWS_ENDPOINT_URL_S3: endpoint, AWS_REGION: region, AWS_ACCESS_KEY_ID: accessKeyId, AWS_SECRET_ACCESS_KEY: secretAccessKey } = env;
  if (!endpoint || !region || !accessKeyId || !secretAccessKey) throw new Error('Configuração de mídia Neon incompleta.');
  const client = new S3Client({
    endpoint, region, credentials: { accessKeyId, secretAccessKey }, forcePathStyle: true,
    requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED',
  });
  return {
    async check() {
      await client.send(new HeadBucketCommand({ Bucket: bucket }), { abortSignal: AbortSignal.timeout(8000) });
    },
    async read(key) {
      if (!mediaKey.test(key)) throw new Error('Nome de mídia inválido.');
      const result = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }), { abortSignal: AbortSignal.timeout(8000) });
      if (!result.Body || !result.ContentLength || result.ContentLength > maximumBytes) {
        result.Body?.destroy();
        throw new Error('Tamanho de mídia inválido.');
      }
      return Buffer.from(await result.Body.transformToByteArray());
    },
    close() { client.destroy(); },
  };
}
