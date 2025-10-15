import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface AuthPageProps {
  error?: string;
  details?: string;
}

const AuthPage: React.FC<AuthPageProps> = ({ error, details }) => {
  const navigate = useNavigate();

  useEffect(() => {
    // GitHub OAuth 리다이렉트 처리
    const handleAuth = async () => {
      try {
        // 서버에서 GitHub OAuth URL을 가져와서 리다이렉트
        const response = await fetch('/auth');
        if (response.redirected) {
          window.location.href = response.url;
        }
      } catch (err) {
        console.error('Auth redirect failed:', err);
      }
    };

    if (!error) {
      handleAuth();
    }
  }, [error]);

  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          {error ? (
            <div className="space-y-4">
              <div className="text-red-600">
                <svg className="mx-auto h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-gray-900">로그인 실패</h2>
              <p className="text-gray-600">{error}</p>
              {details && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm text-gray-500">상세 정보</summary>
                  <pre className="mt-2 max-h-40 overflow-auto text-xs text-gray-400">{details}</pre>
                </details>
              )}
              <button
                onClick={handleGoHome}
                className="mt-4 flex w-full justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none"
              >
                홈으로 돌아가기
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600"></div>
              <h2 className="text-xl font-semibold text-gray-900">로그인 처리 중...</h2>
              <p className="text-gray-600">잠시만 기다려주세요.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
