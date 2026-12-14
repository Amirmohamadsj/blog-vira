export abstract class  CacheService {
    abstract get(key : string) : Promise<string | null>;

    abstract set(
        key : string,
        value : string,
        ttlSeconds : number,
    ):Promise<void>;

    abstract setIfNotExists(
        key : string,
        value : string,
        ttlSeconds : number,
    ):Promise<boolean>;
    
    abstract del(key : string):Promise<void>;

    abstract delByPattern(pattern: string): Promise<void>;

    

    abstract eval(
        script: string,
        keys: string[],
        args: string[],
    ): Promise<unknown>;

    abstract sAdd(key: string, member: string): Promise<void>;

    abstract sMembers(key: string): Promise<string[]>;

    abstract sRem(key: string, member: string): Promise<void>;
}