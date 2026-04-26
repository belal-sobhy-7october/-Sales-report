/**
 * Enhanced Error Handler Utility
 * Provides descriptive and user-friendly error messages
 */

class ErrorHandler {
  /**
   * Get user-friendly error message based on error type and context
   */
  static getErrorMessage(error, context = '') {
    // Database connection errors
    if (error.code === 'ECONNREFUSED') {
      return 'لا يمكن الاتصال بقاعدة البيانات. يرجى التأكد من تشغيل خادم قاعدة البيانات والتحقق من إعدادات الاتصال.';
    }
    
    if (error.code === 'ENOTFOUND') {
      return 'لا يمكن العثور على خادم قاعدة البيانات. يرجى التحقق من اسم المضيف وإعدادات الشبكة.';
    }
    
    // MySQL specific errors
    if (error.code === 'ER_DUP_ENTRY') {
      if (context.includes('invoice')) {
        return 'رقم الفاتورة هذا مكرر في النظام. يرجى استخدام رقم فاتورة آخر.';
      }
      if (context.includes('item')) {
        return 'كود الصنف هذا مكرر في النظام. يرجى استخدام كود صنف آخر.';
      }
      return 'هذه البيانات مكررة في النظام. يرجى استخدام بيانات مختلفة.';
    }
    
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return 'البيانات المرتبطة غير موجودة. يرجى التأكد من وجود السجلات المرتبطة.';
    }
    
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return 'لا يمكن حذف هذا السجل لأنه مرتبط بسجلات أخرى في النظام.';
    }
    
    if (error.code === 'ER_DATA_TOO_LONG') {
      return 'البيانات المدخلة طويلة جداً. يرجى تقليل حجم البيانات في الحقول المطلوبة.';
    }
    
    if (error.code === 'ER_BAD_NULL_ERROR') {
      return 'بعض الحقول المطلوبة فارغة. يرجى ملء جميع الحقول الإلزامية.';
    }
    
    if (error.code === 'ER_NO_SUCH_TABLE') {
      return 'الجدول المطلوب غير موجود في قاعدة البيانات. يرجى التأكد من هيكل قاعدة البيانات.';
    }
    
    // Validation errors
    if (error.name === 'ValidationError') {
      return 'بيانات غير صالحة. يرجى التحقق من جميع الحقول والمحاولة مرة أخرى.';
    }
    
    // JSON parsing errors
    if (error instanceof SyntaxError && error.message.includes('JSON')) {
      return 'خطأ في معالجة البيانات. يرجى التأكد من صحة البيانات المدخلة.';
    }
    
    // Network/timeout errors
    if (error.code === 'ETIMEDOUT') {
      return 'انتهت مهلة الاتصال. يرجى المحاولة مرة أخرى لاحقاً.';
    }
    
    // File system errors
    if (error.code === 'ENOENT') {
      return 'الملف المطلوب غير موجود.';
    }
    
    if (error.code === 'EACCES') {
      return 'لا يوجد صلاحية للوصول إلى هذا الملف أو المجلد.';
    }
    
    // Context-specific errors
    if (context.includes('invoice') && context.includes('add')) {
      return 'حدث خطأ أثناء إضافة الفاتورة. يرجى التحقق من البيانات والمحاولة مرة أخرى.';
    }
    
    if (context.includes('invoice') && context.includes('update')) {
      return 'حدث خطأ أثناء تحديث الفاتورة. يرجى التحقق من البيانات والمحاولة مرة أخرى.';
    }
    
    if (context.includes('invoice') && context.includes('delete')) {
      return 'حدث خطأ أثناء حذف الفاتورة. قد تكون الفاتورة مرتبطة ببيانات أخرى.';
    }
    
    if (context.includes('item') && context.includes('add')) {
      return 'حدث خطأ أثناء إضافة الصنف. يرجى التحقق من البيانات والمحاولة مرة أخرى.';
    }
    
    if (context.includes('item') && context.includes('update')) {
      return 'حدث خطأ أثناء تحديث الصنف. يرجى التحقق من البيانات والمحاولة مرة أخرى.';
    }
    
    if (context.includes('item') && context.includes('delete')) {
      return 'حدث خطأ أثناء حذف الصنف. قد يكون الصنف مرتبطاً بفواتير.';
    }
    
    if (context.includes('report')) {
      return 'حدث خطأ أثناء إنشاء التقرير. يرجى التحقق من معايير البحث والمحاولة مرة أخرى.';
    }
    
    if (context.includes('database') || context.includes('db')) {
      return 'حدث خطأ في قاعدة البيانات. يرجى المحاولة مرة أخرى أو التواصل مع مدير النظام.';
    }
    
    // Generic fallback with more specific information
    if (error.sqlMessage) {
      return `خطأ في قاعدة البيانات: ${this.simplifySqlMessage(error.sqlMessage)}`;
    }
    
    if (error.message) {
      return `حدث خطأ غير متوقع: ${this.simplifyErrorMessage(error.message)}`;
    }
    
    // Final fallback
    return 'حدث خطأ غير متوقع في النظام. يرجى المحاولة مرة أخرى لاحقاً أو التواصل مع الدعم الفني.';
  }
  
  /**
   * Simplify SQL error messages for better user experience
   */
  static simplifySqlMessage(sqlMessage) {
    if (sqlMessage.includes('Duplicate entry')) {
      return 'بيانات مكررة في النظام';
    }
    
    if (sqlMessage.includes('foreign key constraint')) {
      return 'هذه البيانات مرتبطة ببيانات أخرى في النظام';
    }
    
    if (sqlMessage.includes('cannot be null')) {
      return 'بعض الحقول المطلوبة فارغة';
    }
    
    if (sqlMessage.includes('Data too long')) {
      return 'البيانات المدخلة طويلة جداً';
    }
    
    if (sqlMessage.includes('Incorrect')) {
      return 'بيانات غير صحيحة';
    }
    
    return 'خطأ في قاعدة البيانات';
  }
  
  /**
   * Simplify general error messages
   */
  static simplifyErrorMessage(message) {
    if (message.includes('timeout')) {
      return 'انتهت مهلة العملية';
    }
    
    if (message.includes('connection')) {
      return 'مشكلة في الاتصال';
    }
    
    if (message.includes('permission')) {
      return 'مشكلة في الصلاحيات';
    }
    
    if (message.includes('not found')) {
      return 'البيانات المطلوبة غير موجودة';
    }
    
    return 'خطأ في النظام';
  }
  
  /**
   * Log error with context for debugging
   */
  static logError(error, context = '', userId = null) {
    const logData = {
      timestamp: new Date().toISOString(),
      context: context,
      userId: userId,
      error: {
        name: error.name,
        message: error.message,
        code: error.code,
        sqlMessage: error.sqlMessage,
        stack: error.stack
      }
    };
    
    console.error('=== ERROR LOG ===');
    console.error(JSON.stringify(logData, null, 2));
    console.error('==================');
  }
  
  /**
   * Handle error and return appropriate response
   */
  static handleError(res, error, context = '', statusCode = 500) {
    const userMessage = this.getErrorMessage(error, context);
    
    // Log the full error for debugging
    this.logError(error, context);
    
    // Return user-friendly error page
    return res.status(statusCode).render('error', {
      message: userMessage,
      context: context,
      timestamp: new Date().toLocaleString('ar-EG'),
      showDetails: process.env.NODE_ENV === 'development'
    });
  }
}

module.exports = ErrorHandler;
