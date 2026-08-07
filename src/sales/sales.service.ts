import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSaleDto } from './dto';

@Injectable()
export class SalesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateSaleDto, userId: number) {
    let total = 0;
    const itemsData = [];

    for (const item of dto.items) {
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId },
      });

      if (!product) {
        throw new BadRequestException(`Product ${item.productId} not found`);
      }

      if (product.stock < item.quantity) {
        throw new BadRequestException(`Insufficient stock for ${product.name}`);
      }

      const subtotal = item.price * item.quantity;
      total += subtotal;

      itemsData.push({
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
        subtotal,
      });
    }

    const discount = dto.discount || 0;
    const tax = dto.tax || 0;
    const finalTotal = total - discount + tax;

    const sale = await this.prisma.$transaction(async (tx) => {
      const createdSale = await tx.sale.create({
        data: {
          total,
          discount,
          tax,
          finalTotal,
          paymentMethod: dto.paymentMethod || 'CASH',
          userId,
          items: {
            create: itemsData,
          },
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      for (const item of dto.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });
      }

      return createdSale;
    });

    return sale;
  }

  async findAll(startDate?: string, endDate?: string) {
    const where: any = {};

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    return this.prisma.sale.findMany({
      where,
      include: {
        items: {
          include: {
            product: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    return this.prisma.sale.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async getTodaySales() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sales = await this.prisma.sale.findMany({
      where: {
        createdAt: {
          gte: today,
        },
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    const totalRevenue = sales.reduce((sum, sale) => sum + sale.finalTotal, 0);
    const totalTransactions = sales.length;

    return {
      sales,
      summary: {
        totalRevenue,
        totalTransactions,
        averageTransaction: totalTransactions > 0 ? totalRevenue / totalTransactions : 0,
      },
    };
  }

  async getReport(startDate: string, endDate: string) {
    const sales = await this.findAll(startDate, endDate);

    const totalRevenue = sales.reduce((sum, sale) => sum + sale.finalTotal, 0);
    const totalCost = sales.reduce((sum, sale) => {
      const cost = sale.items.reduce((itemSum, item) => {
        return itemSum + (item.product.cost * item.quantity);
      }, 0);
      return sum + cost;
    }, 0);
    const profit = totalRevenue - totalCost;

    return {
      totalRevenue,
      totalCost,
      profit,
      profitMargin: totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0,
      totalTransactions: sales.length,
      sales,
    };
  }
}
