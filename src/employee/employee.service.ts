import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { Employee } from './entities/employee.entity';
import * as crypto from 'crypto';

@Injectable()
export class EmployeeService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
  ) {}

  // Secure Password Hashing using PBKDF2 (SHA-256, 10000 iterations)
  hashPassword(password: string, salt: string): string {
    return crypto
      .pbkdf2Sync(password, salt, 10000, 64, 'sha256')
      .toString('hex');
  }

  generateSalt(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  async create(createEmployeeDto: CreateEmployeeDto, userRole?: string): Promise<Employee> {
    if (createEmployeeDto.mobile) {
      await this.ensureUniqueMobile(createEmployeeDto.mobile);
    }

    // Handle credentials
    let credentials: any = {};
    if (createEmployeeDto.username || createEmployeeDto.password || createEmployeeDto.role) {
      if (userRole !== 'admin') {
        throw new BadRequestException('Only administrators can configure system login credentials.');
      }
      
      const username = createEmployeeDto.username?.trim().toLowerCase();
      if (!username || !createEmployeeDto.password || !createEmployeeDto.role) {
        throw new BadRequestException('Username, password, and role are required when login is enabled.');
      }

      await this.ensureUniqueUsername(username);

      const validRoles = ['admin', 'store incharge', 'accountant assistant', 'data entry operator', 'employee'];
      const role = createEmployeeDto.role.trim().toLowerCase();
      if (!validRoles.includes(role)) {
        throw new BadRequestException(`Role must be one of: ${validRoles.join(', ')}`);
      }

      const salt = this.generateSalt();
      const hashedPassword = this.hashPassword(createEmployeeDto.password, salt);

      credentials = {
        username,
        password: hashedPassword,
        salt,
        role,
      };
    }

    const employeeCode = await this.generateEmployeeCode();
    const employee = this.employeeRepository.create({
      ...createEmployeeDto,
      ...credentials,
      employee_code: employeeCode,
    });

    return this.employeeRepository.save(employee) as any;
  }

  async bulkCreate(createEmployeeDtos: CreateEmployeeDto[]) {
    const results: Employee[] = [];
    const errors: { employee: CreateEmployeeDto; error: string }[] = [];

    const latest = await this.employeeRepository
      .createQueryBuilder('employee')
      .select('employee.employee_code', 'employee_code')
      .orderBy('employee.id', 'DESC')
      .limit(1)
      .getRawOne();

    let nextNumber = 1;
    if (latest?.employee_code) {
      const match = /EMP-(\d+)/.exec(latest.employee_code);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      }
    }

    const allEmployees = await this.employeeRepository.find();
    const existingMobiles = new Set(
      allEmployees.map((e) => e.mobile).filter(Boolean),
    );
    const existingEmails = new Set(
      allEmployees.map((e) => e.email?.toLowerCase().trim()).filter(Boolean),
    );

    for (const dto of createEmployeeDtos) {
      try {
        if (!dto.name) {
          throw new Error('Name is required.');
        }

        if (dto.mobile) {
          const mobileStr = String(dto.mobile).trim();
          if (existingMobiles.has(mobileStr)) {
            throw new Error(`Mobile number '${mobileStr}' already exists.`);
          }
        }

        if (dto.email) {
          const emailStr = String(dto.email).toLowerCase().trim();
          if (emailStr && existingEmails.has(emailStr)) {
            throw new Error(`Email address '${emailStr}' already exists.`);
          }
        }

        const employeeCode = `EMP-${nextNumber++}`;
        const employee = this.employeeRepository.create({
          ...dto,
          employee_code: employeeCode,
          mobile: dto.mobile ? String(dto.mobile).trim() : undefined,
          email: dto.email ? String(dto.email).trim() : undefined,
        });

        const saved = await this.employeeRepository.save(employee);
        if (saved.mobile) {
          existingMobiles.add(saved.mobile);
        }
        if (saved.email) {
          existingEmails.add(saved.email.toLowerCase().trim());
        }
        results.push(saved);
      } catch (err: any) {
        errors.push({
          employee: dto,
          error: err.message || 'Validation failed',
        });
      }
    }

    return {
      successCount: results.length,
      errorCount: errors.length,
      inserted: results,
      errors,
    };
  }

  findAll() {
    return this.employeeRepository.find();
  }

  findOne(id: number) {
    return this.employeeRepository.findOne({ where: { id } });
  }

  async findOneByUsername(username: string): Promise<Employee | null> {
    return this.employeeRepository.findOne({
      where: { username: username.toLowerCase().trim() },
    });
  }

  async update(id: number, updateEmployeeDto: any, userRole?: string) {
    if (updateEmployeeDto.mobile) {
      await this.ensureUniqueMobile(updateEmployeeDto.mobile, id);
    }

    const employee = await this.findOne(id);
    if (!employee) {
      throw new BadRequestException('Employee not found.');
    }

    // Credentials logic
    const hasCredentialFields = 
      'username' in updateEmployeeDto || 
      'password' in updateEmployeeDto || 
      'role' in updateEmployeeDto;

    if (hasCredentialFields) {
      if (userRole !== 'admin') {
        throw new BadRequestException('Only administrators can configure system login credentials.');
      }

      if (updateEmployeeDto.username) {
        const username = updateEmployeeDto.username.trim().toLowerCase();
        await this.ensureUniqueUsername(username, id);
        employee.username = username;
      } else if (updateEmployeeDto.username === null) {
        employee.username = null;
        employee.password = null;
        employee.salt = null;
        employee.role = null;
      }

      if (updateEmployeeDto.password) {
        const salt = this.generateSalt();
        employee.password = this.hashPassword(updateEmployeeDto.password, salt);
        employee.salt = salt;
      } else if (updateEmployeeDto.password === null) {
        employee.password = null;
        employee.salt = null;
      }

      if (updateEmployeeDto.role) {
        const role = updateEmployeeDto.role.trim().toLowerCase();
        const validRoles = ['admin', 'store incharge', 'accountant assistant', 'data entry operator', 'employee'];
        if (!validRoles.includes(role)) {
          throw new BadRequestException(`Role must be one of: ${validRoles.join(', ')}`);
        }
        employee.role = role;
      } else if (updateEmployeeDto.role === null) {
        employee.role = null;
      }
    }

    // Merge other normal fields
    if ('name' in updateEmployeeDto) employee.name = updateEmployeeDto.name;
    if ('department' in updateEmployeeDto) employee.department = updateEmployeeDto.department;
    if ('designation' in updateEmployeeDto) employee.designation = updateEmployeeDto.designation;
    if ('mobile' in updateEmployeeDto) employee.mobile = updateEmployeeDto.mobile;
    if ('email' in updateEmployeeDto) employee.email = updateEmployeeDto.email ? updateEmployeeDto.email.trim() : null;

    return this.employeeRepository.save(employee) as any;
  }

  remove(id: number) {
    return this.employeeRepository.delete(id);
  }

  private async ensureUniqueMobile(mobile: string, ignoreId?: number) {
    const existing = await this.employeeRepository.findOne({ where: { mobile } });
    if (existing && existing.id !== ignoreId) {
      throw new BadRequestException('Mobile number already exists.');
    }
  }

  private async ensureUniqueUsername(username: string, ignoreId?: number) {
    const existing = await this.employeeRepository.findOne({ where: { username } });
    if (existing && existing.id !== ignoreId) {
      throw new BadRequestException(`Username '${username}' already exists.`);
    }
  }

  async generateEmployeeCode(): Promise<string> {
    const latest = await this.employeeRepository
      .createQueryBuilder('employee')
      .select('employee.employee_code', 'employee_code')
      .orderBy('employee.id', 'DESC')
      .limit(1)
      .getRawOne();

    let nextNumber = 1;
    if (latest?.employee_code) {
      const match = /EMP-(\d+)/.exec(latest.employee_code);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      }
    }

    return `EMP-${nextNumber}`;
  }
}
