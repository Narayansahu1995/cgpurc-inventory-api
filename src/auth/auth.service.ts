import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { EmployeeService } from '../employee/employee.service';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class AuthService {
  constructor(private readonly employeeService: EmployeeService) {}

  private readonly permissionsFilePath = path.resolve(
    process.cwd(),
    'src/auth/permissions.json'
  );

  getPermissions(): any {
    try {
      if (fs.existsSync(this.permissionsFilePath)) {
        const data = fs.readFileSync(this.permissionsFilePath, 'utf8');
        return JSON.parse(data);
      }
    } catch (e) {
      console.error('Failed to read permissions file:', e);
    }
    
    // Default fallback
    return {
      'store incharge': [
        'Overview',
        'Employees',
        'Stock Entries',
        'Issued Items',
        'Inventory Items',
      ],
      'accountant assistant': [
        'Overview',
        'Employees',
        'Salary Management',
      ],
      'data entry operator': [
        'Overview',
        'Brochure Entry',
      ],
      'employee': [
        'Overview',
        'Requisitions',
      ],
    };
  }

  updatePermissions(newPermissions: any): any {
    try {
      fs.writeFileSync(
        this.permissionsFilePath,
        JSON.stringify(newPermissions, null, 2),
        'utf8'
      );
      return newPermissions;
    } catch (e) {
      throw new BadRequestException('Failed to update permissions configuration.');
    }
  }

  async validateUser(username: string, passwordStr: string): Promise<any> {
    const employee = await this.employeeService.findOneByUsername(username);
    if (!employee || !employee.password) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const hashedInput = this.employeeService.hashPassword(passwordStr, employee.salt || '');
    if (hashedInput !== employee.password) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const empObj = { ...employee };
    delete empObj.password;
    delete empObj.salt;
    return empObj;
  }

  async login(username: string, passwordStr: string): Promise<any> {
    const employee = await this.validateUser(username, passwordStr);
    
    // Custom JWT token payload
    const payload = {
      sub: employee.id,
      username: employee.username,
      role: employee.role,
      employee_id: employee.id,
      exp: Date.now() + 2 * 60 * 60 * 1000, // Token expires in 2 hours
    };

    const token = this.generateToken(payload);

    return {
      token,
      user: {
        id: employee.id,
        username: employee.username,
        role: employee.role,
        name: employee.name,
        employee_id: employee.id,
        employee: employee,
      },
    };
  }

  // Generates a custom base64 token signed with a secure SHA-256 HMAC
  private generateToken(payload: any): string {
    const header = { alg: 'HS256', typ: 'JWT' };
    
    const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
    
    const secret = process.env.JWT_SECRET || 'your_jwt_secret_here';
    
    // Generate signature using SHA-256 HMAC
    const signature = crypto
      .createHmac('sha256', secret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest('hex');

    return `${encodedHeader}.${encodedPayload}.${signature}`;
  }

  // Seeding helper to create default admin account if table is empty
  async seedDefaultAdmin(): Promise<any> {
    const allEmployees = await this.employeeService.findAll();
    const hasAdmin = allEmployees.some((emp) => emp.role === 'admin');
    if (hasAdmin) {
      throw new BadRequestException('Database is already seeded. Access Denied.');
    }

    // Seed default admin: admin / admin123
    const seededAdmin = await this.employeeService.create(
      {
        name: 'System Administrator',
        username: 'admin',
        password: 'admin123',
        role: 'admin',
        department: 'Administration',
        designation: 'System Administrator',
      },
      'admin'
    );

    return {
      message: 'Initial administrator successfully seeded!',
      credentials: {
        username: 'admin',
        password: 'admin123',
        role: seededAdmin.role,
      },
    };
  }
}
