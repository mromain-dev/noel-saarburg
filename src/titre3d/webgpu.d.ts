// WebGPU n'est pas encore dans les types de TypeScript 5.9 : ces quelques noms suffisent, sans nouvelle dépendance.
/* eslint-disable @typescript-eslint/no-explicit-any */
type Gpu = any;
declare const GPUBufferUsage: Record<'COPY_DST' | 'INDEX' | 'VERTEX' | 'UNIFORM' | 'STORAGE', number>;
declare const GPUTextureUsage: Record<'COPY_DST' | 'TEXTURE_BINDING' | 'STORAGE_BINDING' | 'RENDER_ATTACHMENT', number> & { TRANSIENT_ATTACHMENT?: number };
