import { JsonStorageS3 as Storage } from '~/utils/jsonstorages3.js';
import { Config } from '~/utils/config.js';
import { ConfigService } from '@nestjs/config';

//
// get archived world rankings data
// implements a basic cache to avoid hitting back end storage with
// repeated calls
//
export class PGAWorldRankingsArchive {
  private readonly config: Config;
  private readonly archive: Storage;

  constructor(
    configService: ConfigService,
    private readonly year: number,
  ) {
    this.config = new Config(configService);
    this.archive = new Storage(
      this.config.getStorageConfig(),
      this.config.archive.getWorldRankingsBucket(),
    );
  }

  private getId() {
    const id = this.config.archive.getWorldRankingsId(this.year);
    return id;
  }

  public async exists() {
    const id = this.getId();

    console.log('checking if item exists in archive with id ' + id);
    // go to the archives next
    const result = await this.archive.exists(id).catch((e) => {
      console.log('error querying item ' + id);
      return null;
    });
    return result;
  }

  public async get() {
    const id = this.getId();

    console.log('retrieving item from archive with id ' + id);

    // go to the archives next
    const result = await this.archive.exists(id).catch((e) => {
      console.log('error querying item ' + id);
      return null;
    });

    if (!result) {
      console.log('no archive item found!');
      return null;
    }

    console.log('found item in archive!');
    const records = await this.archive.get(id).catch((e) => {
      console.log('error retrieving item ' + id);
      return null;
    });
    return records;
  }

  public async put(records: any[]) {
    const id = this.getId();

    try {
      const result = await this.archive.put(id, records);
      console.log('stored item with id ' + id + ' in archive!');
      return result;
    } catch (e) {
      console.log('error storing item!');
      return null;
    }
  }
}
