import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Salary } from './entities/salary.entity';
import { CreateSalaryDto } from './dto/create-salary.dto';
import { UpdateSalaryDto } from './dto/update-salary.dto';
import { Employee } from '../employee/entities/employee.entity';

@Injectable()
export class SalaryService {
  constructor(
    @InjectRepository(Salary)
    private readonly salaryRepository: Repository<Salary>,
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
  ) {}

  private calculateTotals(data: {
    basic: number;
    da: number;
    cca: number;
    hra: number;
    cps_employer_share: number;
    tds: number;
    pli_advance: number;
    pli_service_tax: number;
    vehicle_charge?: number;
    cps_employer_deduction: number;
    cps_employee_deduction: number;
  }) {
    const basic = Number(data.basic || 0);
    const da = Number(data.da || 0);
    const cca = Number(data.cca || 0);
    const hra = Number(data.hra || 0);
    const cps_employer_share = Number(data.cps_employer_share || 0);

    const tds = Number(data.tds || 0);
    const pli_advance = Number(data.pli_advance || 0);
    const pli_service_tax = Number(data.pli_service_tax || 0);
    const vehicle_charge = Number(data.vehicle_charge || 0);
    const cps_employer_deduction = Number(data.cps_employer_deduction || 0);
    const cps_employee_deduction = Number(data.cps_employee_deduction || 0);

    const gross_earnings = basic + da + cca + hra + cps_employer_share;
    const total_deductions = tds + pli_advance + pli_service_tax + vehicle_charge + cps_employer_deduction + cps_employee_deduction;
    const net_payable = gross_earnings - total_deductions;

    return {
      basic,
      da,
      cca,
      hra,
      cps_employer_share,
      tds,
      pli_advance,
      pli_service_tax,
      vehicle_charge,
      cps_employer_deduction,
      cps_employee_deduction,
      gross_earnings,
      total_deductions,
      net_payable,
    };
  }

  async create(createDto: CreateSalaryDto) {
    // Check if employee exists
    const employee = await this.employeeRepository.findOne({
      where: { id: createDto.employee_id },
    });
    if (!employee) {
      throw new NotFoundException(`Employee with ID ${createDto.employee_id} not found.`);
    }

    const calculated = this.calculateTotals(createDto);

    const salary = this.salaryRepository.create({
      ...createDto,
      ...calculated,
    });

    const saved = await this.salaryRepository.save(salary);
    return this.findOne(saved.id!);
  }

  async findAll(user?: { id: number; role: string }) {
    const isEmployee = user?.role === 'employee';
    const where = isEmployee ? { employee_id: user.id } : {};

    return this.salaryRepository.find({
      where,
      relations: {
        employee: true,
      },
      order: {
        year: 'DESC',
        month: 'ASC',
        id: 'DESC',
      },
    });
  }

  async findOne(id: number) {
    const salary = await this.salaryRepository.findOne({
      where: { id },
      relations: {
        employee: true,
      },
    });

    if (!salary) {
      throw new NotFoundException(`Salary slip with ID ${id} not found.`);
    }

    return salary;
  }

  async update(id: number, updateDto: UpdateSalaryDto) {
    const salary = await this.findOne(id);

    if (updateDto.employee_id && updateDto.employee_id !== salary.employee_id) {
      const employee = await this.employeeRepository.findOne({
        where: { id: updateDto.employee_id },
      });
      if (!employee) {
        throw new NotFoundException(`Employee with ID ${updateDto.employee_id} not found.`);
      }
    }

    const merged = { ...salary, ...updateDto };

    const calculated = this.calculateTotals({
      basic: merged.basic!,
      da: merged.da!,
      cca: merged.cca!,
      hra: merged.hra!,
      cps_employer_share: merged.cps_employer_share!,
      tds: merged.tds!,
      pli_advance: merged.pli_advance!,
      pli_service_tax: merged.pli_service_tax!,
      vehicle_charge: merged.vehicle_charge!,
      cps_employer_deduction: merged.cps_employer_deduction!,
      cps_employee_deduction: merged.cps_employee_deduction!,
    });

    Object.assign(salary, updateDto, calculated);

    await this.salaryRepository.save(salary);
    return this.findOne(id);
  }

  async remove(id: number) {
    const salary = await this.findOne(id);
    await this.salaryRepository.remove(salary);
    return { success: true, message: `Salary slip with ID ${id} removed.` };
  }
}
