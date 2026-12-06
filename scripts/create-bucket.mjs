import {
  CreateBucketCommand,
  HeadBucketCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";

const endpoint = process.env.S3_ENDPOINT || "";
const bucket = process.env.S3_BUCKET || "";
const accessKey = process.env.S3_ACCESS_KEY || "";
const secretKey = process.env.S3_SECRET_KEY || "";
const region = process.env.S3_REGION || "us-east-1";

if (!endpoint || !bucket || !accessKey || !secretKey) {
  console.error("Set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, and S3_SECRET_KEY in .env, then run npm run bucket.");
  process.exit(1);
}

const client = new S3Client({
  region,
  endpoint,
  forcePathStyle: true,
  credentials: { accessKeyId: accessKey, secretAccessKey: secretKey },
});

try {
  await client.send(new HeadBucketCommand({ Bucket: bucket }));
  console.log(`Bucket ${bucket} already exists.`);
} catch (error) {
  const status = error instanceof S3ServiceException ? error.$metadata?.httpStatusCode : undefined;
  if (status !== 404 && status !== 403) {
    const name = error instanceof Error ? error.name : "S3 error";
    console.error(`${name}: could not check bucket ${bucket}.`);
    process.exit(1);
  }
  await client.send(new CreateBucketCommand({ Bucket: bucket }));
  console.log(`Created private bucket ${bucket}.`);
}
