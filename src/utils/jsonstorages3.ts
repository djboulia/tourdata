/**
 * read and write JSON data object to Amazon S3
 */

import {
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  S3ClientConfig,
} from '@aws-sdk/client-s3';

/**
 * Encapsulates interacting with Object storage for listing, storing
 * and retrieving JSON data
 *
 * @param {Object} serviceCredentials object consisting of:
 *      accessKeyId: key from Amazon
 *      secretAccessKey: secret key from Amazon
 *
 * @param {String} bucket the name of the bucket to access
 */
export class JsonStorageS3 {
  private readonly s3: S3Client;

  constructor(
    serviceCredentials: S3ClientConfig,
    private readonly bucket: string,
  ) {
    this.s3 = new S3Client(serviceCredentials);
  }

  public async keys() {
    console.log(`listing keys in bucket ${this.bucket}`);

    // Set up S3 command
    const command = new ListObjectsV2Command({
      Bucket: this.bucket,
      Prefix: '',
    });

    const data = await this.s3.send(command);

    const result = [];

    if (data != null && data.Contents != null) {
      console.log(
        `Storage.keys: ${data.Contents.length} items retrieved successfully.`,
      );

      for (let i = 0; i < data.Contents.length; i++) {
        const itemKey = data.Contents[i].Key;
        const itemSize = data.Contents[i].Size;

        result.push({ name: itemKey, size: itemSize });
      }
    } else {
      console.log(`ERROR: no data from listObjects!`);
    }

    return result;
  }

  /**
   * see if the key exists in the bucket
   *
   * @param {String} key object to query
   * @returns true if key exists in bucket, false otherwise
   */
  public async exists(key: string) {
    // Set up S3 parameters
    const command = new HeadObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    console.log('exists: checking if key exists: ', this.bucket, key);

    const response = await this.s3.send(command).catch((e) => {
      console.log(`Error checking if key exists: ${e}`);
      return null;
    });
    return response != null;
  }

  /**
   * return the contents of this key.  note that we assume that a
   * valid JSON object is stored and that's what we retrieve
   *
   * @param {String} key bucket to retrieve
   * @returns JSON object with resulting key data
   */
  public async get(key: string) {
    console.log(`Retrieving item from bucket: ${this.bucket}, key: ${key}`);

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    const response = await this.s3.send(command);

    // SDK v3 provides helper methods on Body streams
    const str = await response?.Body?.transformToString();
    if (!str) {
      return null;
    }
    return JSON.parse(str);
  }

  /**
   * store the contents of this key.  note that we assume a
   * javascript object as input that we serialize to a string
   *
   * @param {String} key bucket to retrieve
   * @param {Object} data Javascript object to store
   * @returns the content that was stored
   */
  public async put(key: string, data: any) {
    const str = JSON.stringify(data);

    console.log(
      `Storing item from bucket: ${this.bucket}, key: ${key}, ${str.length} bytes`,
    );

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: str, // String, Buffer, Uint8Array, or Readable stream
      ContentType: 'application/json',
    });
    await this.s3.send(command);

    return str;
  }
}
