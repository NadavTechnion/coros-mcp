import axios, { AxiosInstance } from 'axios';
import { createHash, createCipheriv } from 'crypto';
import { z } from 'zod';

// Response schemas based on coros-api reference
const CorosResponseBase = z.object({
    apiCode: z.string(),
    message: z.string(),
    result: z.string(),
});

const CorosResponse = <T extends z.ZodType>(dataSchema: T) =>
    z.object({
        ...CorosResponseBase.shape,
        data: dataSchema,
    });

// Login response
const LoginData = z.object({
    accessToken: z.string(),
});

const LoginResponse = CorosResponse(LoginData);

// Activity schemas
const Activity = z.object({
    date: z.number(),
    labelId: z.string(),
    name: z.string().nullish(),
    sportType: z.number(),
});

const QueryActivitiesData = z.object({
    count: z.number(),
    dataList: z.array(Activity).optional(),
    pageNumber: z.number().optional(),
    totalPage: z.number().optional(),
});

const QueryActivitiesResponse = CorosResponse(QueryActivitiesData);

// Activity detail response
const DownloadActivityDetailData = z.object({
    fileUrl: z.string(),
});

const DownloadActivityDetailResponse = CorosResponse(DownloadActivityDetailData);

export interface CorosConfig {
    apiUrl: string;
    email: string;
    password: string;
}

export interface Activity {
    date: number;
    labelId: string;
    name?: string | null;
    sportType: number;
}

export class CorosClient {
    private axiosInstance: AxiosInstance;
    private accessToken?: string;
    private config: CorosConfig;

    constructor(config: CorosConfig) {
        this.config = config;
        this.axiosInstance = axios.create({
            baseURL: config.apiUrl,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }

    /**
     * Login to Coros and obtain access token
     */
    async login(): Promise<void> {
        const hashedPassword = createHash('md5')
            .update(this.config.password)
            .digest('hex');

        const response = await this.axiosInstance.post('/account/login', {
            account: this.config.email,
            accountType: 2,
            pwd: hashedPassword,
        });

        const parsed = LoginResponse.parse(response.data);

        if (parsed.result !== '0000') {
            throw new Error(`Login failed: ${parsed.message}`);
        }

        this.accessToken = parsed.data.accessToken;
    }

    /**
     * Ensure we have a valid access token
     */
    private ensureAuthenticated(): void {
        if (!this.accessToken) {
            throw new Error('Not authenticated. Call login() first.');
        }
    }

    /**
     * Query activities with pagination
     */
    async queryActivities(params: {
        pageSize?: number;
        pageNumber?: number;
        from?: Date;
        to?: Date;
        sportTypes?: string[];
    }): Promise<Activity[]> {
        this.ensureAuthenticated();

        const {
            pageSize = 20,
            pageNumber = 1,
            from,
            to,
            sportTypes = [],
        } = params;

        const url = new URL('/activity/query', this.config.apiUrl);
        url.searchParams.append('size', String(pageSize));
        url.searchParams.append('pageNumber', String(pageNumber));

        if (sportTypes.length > 0) {
            url.searchParams.append('modeList', sportTypes.join(','));
        }

        if (from) {
            const startDay = this.formatDate(from);
            url.searchParams.append('startDay', startDay);
        }

        if (to) {
            const endDay = this.formatDate(to);
            url.searchParams.append('endDay', endDay);
        }

        const response = await this.axiosInstance.get(url.pathname + url.search, {
            headers: {
                accessToken: this.accessToken!,
            },
        });

        const parsed = QueryActivitiesResponse.parse(response.data);

        if (parsed.result !== '0000') {
            throw new Error(`Query activities failed: ${parsed.message}`);
        }

        const activities = parsed.data.dataList ?? [];

        // Recursively fetch all pages if there are more
        if (pageNumber < (parsed.data.totalPage ?? 0)) {
            const nextActivities = await this.queryActivities({
                ...params,
                pageNumber: pageNumber + 1,
            });
            activities.push(...nextActivities);
        }

        return activities;
    }

    /**
     * Download activity detail file URL
     */
    async downloadActivityDetail(params: {
        labelId: string;
        sportType: number;
        fileType: string;
    }): Promise<string> {
        this.ensureAuthenticated();

        const { labelId, sportType, fileType } = params;

        const url = new URL('/activity/detail/download', this.config.apiUrl);
        url.searchParams.append('labelId', labelId);
        url.searchParams.append('sportType', String(sportType));
        url.searchParams.append('fileType', fileType);

        const response = await this.axiosInstance.post(
            url.pathname + url.search,
            undefined,
            {
                headers: {
                    accessToken: this.accessToken!,
                },
            }
        );

        const parsed = DownloadActivityDetailResponse.parse(response.data);

        if (parsed.result !== '0000') {
            throw new Error(`Download activity detail failed: ${parsed.message}`);
        }

        return parsed.data.fileUrl;
    }

    /**
     * Format date to YYYYMMDD
     */
    private formatDate(date: Date): string {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}${month}${day}`;
    }

    /**
     * Get private profile including training zones
     */
    async getPrivateProfile(): Promise<any> {
        this.ensureAuthenticated();

        const response = await this.axiosInstance.post(
            '/profile/private/query',
            {},
            {
                headers: {
                    accessToken: this.accessToken!,
                },
            }
        );

        if (response.data.result !== '0000') {
            throw new Error(`Get private profile failed: ${response.data.message}`);
        }

        return response.data.data;
    }

    /**
     * Get EvoLab metrics (fitness, training status, recovery)
     */
    async getAnalyseData(): Promise<any> {
        this.ensureAuthenticated();

        const response = await this.axiosInstance.post(
            '/analyse/query',
            {},
            {
                headers: {
                    accessToken: this.accessToken!,
                },
            }
        );

        if (response.data.result !== '0000') {
            throw new Error(`Get analyse data failed: ${response.data.message}`);
        }

        return response.data.data;
    }

    /**
     * Get training schedule summary
     */
    async getTrainingScheduleSummary(params: {
        startDate: string;
        endDate: string;
    }): Promise<any> {
        this.ensureAuthenticated();

        const response = await this.axiosInstance.post(
            '/training/schedule/querysum',
            {
                startDate: params.startDate,
                endDate: params.endDate,
            },
            {
                headers: {
                    accessToken: this.accessToken!,
                },
            }
        );

        if (response.data.result !== '0000') {
            throw new Error(`Get training schedule summary failed: ${response.data.message}`);
        }

        return response.data.data;
    }

    /**
     * Get detailed training schedule
     */
    async getTrainingSchedule(params: {
        startDate: string;
        endDate: string;
    }): Promise<any> {
        this.ensureAuthenticated();

        const response = await this.axiosInstance.post(
            '/training/schedule/query',
            {
                startDate: params.startDate,
                endDate: params.endDate,
            },
            {
                headers: {
                    accessToken: this.accessToken!,
                },
            }
        );

        if (response.data.result !== '0000') {
            throw new Error(`Get training schedule failed: ${response.data.message}`);
        }

        return response.data.data;
    }

    /**
     * Get sport type list
     */
    async getSportTypeList(): Promise<Record<number, string>> {
        this.ensureAuthenticated();

        const response = await this.axiosInstance.get(
            '/activity/fit/getImportSportList',
            {
                headers: {
                    accessToken: this.accessToken!,
                },
            }
        );

        if (response.data.result !== '0000') {
            throw new Error(`Get sport type list failed: ${response.data.message}`);
        }

        return response.data.data || {};
    }

    /**
     * Get detailed activity data
     */
    async getActivityDetail(params: {
        labelId: string;
        sportType: number;
    }): Promise<any> {
        this.ensureAuthenticated();

        const url = new URL('/activity/detail/query', this.config.apiUrl);
        url.searchParams.append('labelId', params.labelId);
        url.searchParams.append('sportType', String(params.sportType));
        url.searchParams.append('screenW', '1920');
        url.searchParams.append('screenH', '1080');

        const response = await this.axiosInstance.post(
            url.pathname + url.search,
            {},
            {
                headers: {
                    accessToken: this.accessToken!,
                },
            }
        );

        if (response.data.result !== '0000') {
            throw new Error(`Get activity detail failed: ${response.data.message || response.data.result}`);
        }

        return response.data.data;
    }

    /**
     * Get nightly sleep data (stages + sleep HR) for a date range.
     *
     * Sleep lives on the COROS *mobile* API (api.coros.com / apieu.coros.com),
     * a different host from the Training Hub web API, with its own login that
     * requires AES-encrypted credentials. Encryption scheme (XOR with a random
     * appKey, AES-128-CBC with a fixed IV) was reverse-engineered from the
     * COROS Android app by the cygnusb/coros-mcp project — credit to them.
     */
    async getSleepData(params: { from: Date; to: Date }): Promise<any> {
        const token = await this.mobileLogin();
        const mobileBase = this.mobileBaseUrl();

        const fmt = (d: Date) =>
            d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

        const response = await axios.post(
            `${mobileBase}/coros/data/statistic/daily`,
            {
                allDeviceSleep: 1,
                dataType: [5],
                dataVersion: 0,
                startTime: fmt(params.from),
                endTime: fmt(params.to),
                statisticType: 1,
            },
            {
                params: { accessToken: token },
                headers: {
                    'Content-Type': 'application/json',
                    accesstoken: token,
                },
            }
        );

        if (response.data.result !== '0000') {
            throw new Error(`Get sleep data failed: ${response.data.message || response.data.result}`);
        }

        return response.data.data;
    }

    private mobileBaseUrl(): string {
        if (this.config.apiUrl.includes('teameuapi')) return 'https://apieu.coros.com';
        if (this.config.apiUrl.includes('teamcnapi')) return 'https://apicn.coros.com';
        return 'https://api.coros.com';
    }

    private mobileAccessToken?: string;

    private async mobileLogin(): Promise<string> {
        if (this.mobileAccessToken) return this.mobileAccessToken;

        const appKey = String(
            Math.floor(1e15 + Math.random() * 9e15)
        );
        const md5 = (s: string) => createHash('md5').update(s).digest('hex');

        const encrypt = (plaintext: string): string => {
            const IV = Buffer.from('weloop3_2015_03#', 'ascii');
            const key = Buffer.from(appKey, 'ascii');
            const data = Buffer.from(plaintext, 'utf8');
            const xored = Buffer.from(data.map((b, i) => b ^ key[i % key.length]));
            const padLen = 16 - (xored.length % 16);
            const padded = Buffer.concat([xored, Buffer.alloc(padLen, padLen)]);
            const cipher = createCipheriv('aes-128-cbc', key, IV);
            cipher.setAutoPadding(false);
            return Buffer.concat([cipher.update(padded), cipher.final()]).toString('base64');
        };

        const response = await axios.post(
            `${this.mobileBaseUrl()}/coros/user/login`,
            {
                account: encrypt(this.config.email) + '\n',
                accountType: 2,
                appKey,
                clientType: 1,
                hasHrCalibrated: 0,
                kbValidity: 0,
                pwd: encrypt(md5(this.config.password)) + '\n',
                region: '310|Europe/Berlin|US',
                skipValidation: false,
            },
            {
                headers: {
                    'content-type': 'application/json',
                    'user-agent': 'okhttp/4.12.0',
                    'request-time': String(Date.now()),
                    yfheader: JSON.stringify({
                        appVersion: 1125917087236096,
                        clientType: 1,
                        language: 'en-US',
                        mobileName: 'sdk_gphone64_arm64,google,Google',
                        releaseType: 1,
                        systemVersion: '13',
                        timezone: 4,
                        versionCode: '404080400',
                    }),
                },
            }
        );

        if (response.data.result !== '0000') {
            throw new Error(`Mobile login failed: ${response.data.message || response.data.result}`);
        }

        const token = response.data.data?.accessToken;
        if (!token) throw new Error('No accessToken in mobile login response');
        this.mobileAccessToken = token;
        return token;
    }
}
