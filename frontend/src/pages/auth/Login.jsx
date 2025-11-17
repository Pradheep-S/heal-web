import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Mail, Lock, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
    clearErrors
  } = useForm();

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    clearErrors();

    try {
      const result = await login({
        email: data.email.toLowerCase().trim(),
        password: data.password
      });

      if (result.success) {
        navigate('/dashboard', { replace: true });
      } else {
        setError('root', {
          type: 'manual',
          message: result.error || 'Invalid email or password'
        });
      }
    } catch (error) {
      setError('root', {
        type: 'manual',
        message: 'Login failed. Please try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const demoCredentials = [
    { role: 'Superadmin', email: 'superadmin@heal.gov.in', password: 'Heal@2024!' },
    { role: 'Admin', email: 'admin@heal.gov.in', password: 'Heal@2024!' },
    { role: 'State', email: 'state@heal.gov.in', password: 'Heal@2024!' },
    { role: 'District', email: 'district@heal.gov.in', password: 'Heal@2024!' },
    { role: 'Sub District', email: 'subdistrict@heal.gov.in', password: 'Heal@2024!' },
    { role: 'Faculty', email: 'faculty@heal.gov.in', password: 'Heal@2024!' },
  ];

  const fillDemoCredentials = (email, password) => {
    const emailInput = document.querySelector('input[name="email"]');
    const passwordInput = document.querySelector('input[name="password"]');
    
    if (emailInput && passwordInput) {
      emailInput.value = email;
      passwordInput.value = password;
      
      // Trigger events to update react-hook-form
      const emailEvent = new Event('input', { bubbles: true });
      const passwordEvent = new Event('input', { bubbles: true });
      emailInput.dispatchEvent(emailEvent);
      passwordInput.dispatchEvent(passwordEvent);
    }
  };

  return (
    <div className="space-y-6">
      {/* Login Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Email Field */}
        <div>
          <label htmlFor="email" className="form-label">
            Email Address
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail className="w-5 h-5 text-gray-400" />
            </div>
            <input
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: 'Please enter a valid email address'
                }
              })}
              type="email"
              id="email"
              className={`form-input pl-10 ${errors.email ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
              placeholder="Enter your email"
              autoComplete="email"
            />
          </div>
          {errors.email && (
            <p className="form-error flex items-center mt-1">
              <AlertCircle className="w-4 h-4 mr-1" />
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Password Field */}
        <div>
          <label htmlFor="password" className="form-label">
            Password
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="w-5 h-5 text-gray-400" />
            </div>
            <input
              {...register('password', {
                required: 'Password is required',
                minLength: {
                  value: 6,
                  message: 'Password must be at least 6 characters'
                }
              })}
              type={showPassword ? 'text' : 'password'}
              id="password"
              className={`form-input pl-10 pr-10 ${errors.password ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
              placeholder="Enter your password"
              autoComplete="current-password"
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff className="w-5 h-5 text-gray-400 hover:text-gray-600" />
              ) : (
                <Eye className="w-5 h-5 text-gray-400 hover:text-gray-600" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="form-error flex items-center mt-1">
              <AlertCircle className="w-4 h-4 mr-1" />
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Global Error */}
        {errors.root && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-400 mr-2" />
              <p className="text-sm text-red-800">{errors.root.message}</p>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full btn-primary flex items-center justify-center py-3"
        >
          {isSubmitting ? (
            <>
              <LoadingSpinner size="sm" color="white" className="mr-2" />
              Signing in...
            </>
          ) : (
            'Sign In'
          )}
        </button>
      </form>

      {/* Demo Credentials */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h3 className="text-sm font-medium text-blue-900 mb-3">Demo Credentials</h3>
        <div className="grid grid-cols-1 gap-2 text-xs">
          {demoCredentials.map((cred, index) => (
            <div key={index} className="flex items-center justify-between bg-white p-2 rounded border">
              <div>
                <span className="font-medium text-gray-700">{cred.role}:</span>
                <span className="text-gray-600 ml-1">{cred.email}</span>
              </div>
              <button
                type="button"
                onClick={() => fillDemoCredentials(cred.email, cred.password)}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Use
              </button>
            </div>
          ))}
        </div>
        <p className="text-xs text-blue-700 mt-2">
          Click "Use" to auto-fill credentials for testing different user roles.
        </p>
      </div>

      {/* Help Text */}
      <div className="text-center">
        <p className="text-sm text-gray-600">
          Need help accessing your account?{' '}
          <a 
            href="mailto:support@heal.gov.in" 
            className="text-primary-600 hover:text-primary-500 font-medium"
          >
            Contact Support
          </a>
        </p>
      </div>
    </div>
  );
};

export default Login;