import type { APIRoute } from 'astro';

// 애드센스 승인 후 .env 에 PUBLIC_ADSENSE_CLIENT=ca-pub-... 를 넣으면 /ads.txt 가 자동으로 채워집니다.
export const GET: APIRoute = () => {
  const client = import.meta.env.PUBLIC_ADSENSE_CLIENT as string | undefined;
  const body = client
    ? `google.com, ${client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`
    : '# PUBLIC_ADSENSE_CLIENT 를 설정하면 이 파일이 채워집니다.\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
